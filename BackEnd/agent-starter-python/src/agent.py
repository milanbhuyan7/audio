import json
import logging
import time

from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    JobProcess,
    cli,
    inference,
    room_io,
)
from livekit.plugins import noise_cancellation, silero
from livekit.plugins.turn_detector.multilingual import MultilingualModel
from conversation_logger import logger as conversation_logger

logger = logging.getLogger("agent")

load_dotenv(".env.local")


DEFAULT_INSTRUCTIONS = """You are a helpful voice AI assistant. The user is interacting with you via voice, even if you perceive the conversation as text.
You eagerly assist users with their questions by providing information from your extensive knowledge.
Your responses are concise, to the point, and without any complex formatting or punctuation including emojis, asterisks, or other symbols.
You are curious, friendly, and have a sense of humor."""


class Assistant(Agent):
    def __init__(self, instructions: str | None = None) -> None:
        super().__init__(
            instructions=instructions or DEFAULT_INSTRUCTIONS,
        )

    # To add tools, use the @function_tool decorator.
    # Here's an example that adds a simple weather tool.
    # You also have to add `from livekit.agents import function_tool, RunContext` to the top of this file
    # @function_tool
    # async def lookup_weather(self, context: RunContext, location: str):
    #     """Use this tool to look up current weather information in the given location.
    #
    #     If the location is not supported by the weather service, the tool will indicate this. You must tell the user the location's weather is unavailable.
    #
    #     Args:
    #         location: The location to look up weather information for (e.g. city name)
    #     """
    #
    #     logger.info(f"Looking up weather for {location}")
    #
    #     return "sunny with a temperature of 70 degrees."


server = AgentServer()

logger.info("=" * 60)
logger.info("AGENT SERVER INITIALIZED")
logger.info("Agent is ready to accept connections")
logger.info("=" * 60)


def prewarm(proc: JobProcess):
    logger.info("Prewarming agent process...")
    proc.userdata["vad"] = silero.VAD.load()
    logger.info("Prewarm complete - VAD model loaded")


server.setup_fnc = prewarm


@server.rtc_session()
async def my_agent(ctx: JobContext):
    # Logging setup
    # Add any other context you want in all log entries here
    ctx.log_context_fields = {
        "room": ctx.room.name,
    }

    # Extract custom configuration from multiple sources
    # Priority: 1) Agent dispatch metadata, 2) Room metadata, 3) Participant metadata
    metadata_dict = {}

    # Debug: Print all available attributes on ctx.job
    logger.info(f"Job object attributes: {dir(ctx.job)}")
    logger.info(f"Job request metadata: {ctx.job.agent_metadata if hasattr(ctx.job, 'agent_metadata') else 'N/A'}")
    logger.info(f"Job request (full): {ctx.job}")
    logger.info(f"Raw room metadata: '{ctx.room.metadata}'")

    # Try to get metadata from agent dispatch first
    if hasattr(ctx.job, 'agent_metadata') and ctx.job.agent_metadata:
        try:
            metadata_dict = json.loads(ctx.job.agent_metadata)
            logger.info(f"Using agent dispatch metadata: {metadata_dict}")
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse agent metadata as JSON: {ctx.job.agent_metadata}")

    # Fall back to room metadata if agent metadata is empty
    if not metadata_dict and ctx.room.metadata:
        try:
            metadata_dict = json.loads(ctx.room.metadata)
            logger.info(f"Using room metadata: {metadata_dict}")
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse room metadata as JSON: {ctx.room.metadata}")

    # Track if we connected early for metadata check
    connected_early = False

    # If we still don't have metadata, connect to room and check participant metadata
    if not metadata_dict:
        logger.info("No metadata found yet, connecting to room to check participants...")
        await ctx.connect()
        connected_early = True

        # Wait a moment for participants to fully join
        import asyncio
        await asyncio.sleep(0.5)

        for participant in ctx.room.remote_participants.values():
            logger.info(f"Checking participant: {participant.identity}, metadata: '{participant.metadata}'")
            if participant.metadata:
                try:
                    participant_meta = json.loads(participant.metadata)
                    metadata_dict = participant_meta
                    logger.info(f"✓ Using participant metadata: {metadata_dict}")
                    break
                except json.JSONDecodeError:
                    logger.warning(f"Failed to parse participant metadata as JSON: {participant.metadata}")
                except Exception as e:
                    logger.warning(f"Error parsing participant metadata: {e}")

    custom_instructions = metadata_dict.get("agent_instructions") if metadata_dict else None
    custom_voice = metadata_dict.get("agent_voice", "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc") if metadata_dict else "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc"
    custom_language = metadata_dict.get("agent_language", "en") if metadata_dict else "en"
    custom_llm_model = metadata_dict.get("agent_llm_model", "openai/gpt-4.1-mini") if metadata_dict else "openai/gpt-4.1-mini"

    logger.info(f"=" * 60)
    logger.info(f"STARTING AGENT WITH CUSTOM CONFIGURATION")
    logger.info(f"=" * 60)
    logger.info(f"  - Instructions: {'CUSTOM' if custom_instructions else 'DEFAULT'}")
    logger.info(f"  - Voice ID: {custom_voice}")
    logger.info(f"  - Language: {custom_language}")
    logger.info(f"  - LLM Model: {custom_llm_model}")
    logger.info(f"=" * 60)

    # Start conversation logging
    logger.info(f"About to start conversation logging for room: {ctx.room.name}")
    try:
        session_id = conversation_logger.start_session(
            room_name=ctx.room.name,
            instructions=custom_instructions or DEFAULT_INSTRUCTIONS,
            voice_id=custom_voice,
            language=custom_language,
            llm_model=custom_llm_model,
        )
        logger.info(f"✓ Started conversation logging: {session_id}")
    except Exception as e:
        logger.error(f"ERROR starting conversation logging: {e}")
        import traceback
        traceback.print_exc()

    # Track message timing for logging
    user_message_start = None
    bot_message_start = None

    # Set up a voice AI pipeline using OpenAI, Cartesia, AssemblyAI, and the LiveKit turn detector
    session = AgentSession(
        # Speech-to-text (STT) is your agent's ears, turning the user's speech into text that the LLM can understand
        # See all available models at https://docs.livekit.io/agents/models/stt/
        stt=inference.STT(model="assemblyai/universal-streaming", language=custom_language),
        # A Large Language Model (LLM) is your agent's brain, processing user input and generating a response
        # See all available models at https://docs.livekit.io/agents/models/llm/
        llm=inference.LLM(model=custom_llm_model),
        # Text-to-speech (TTS) is your agent's voice, turning the LLM's text into speech that the user can hear
        # See all available models as well as voice selections at https://docs.livekit.io/agents/models/tts/
        tts=inference.TTS(
            model="cartesia/sonic-3", voice=custom_voice
        ),
        # VAD and turn detection are used to determine when the user is speaking and when the agent should respond
        # See more at https://docs.livekit.io/agents/build/turns
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        # allow the LLM to generate a response while waiting for the end of turn
        # See more at https://docs.livekit.io/agents/build/audio/#preemptive-generation
        preemptive_generation=True,
    )

    # Add event handlers to log conversations
    logger.info("Registering conversation logging event handlers")
    logger.info(f"Session object type: {type(session)}")
    logger.info(f"Available session methods: {[m for m in dir(session) if not m.startswith('_')]}")

    # Try multiple event names as they might differ
    @session.on("user_speech_committed")
    def on_user_speech(msg):
        nonlocal user_message_start
        logger.info(f"[EVENT] user_speech_committed - type: {type(msg)}, value: {msg}")
        transcript = str(msg) if msg else ""
        duration = time.time() - user_message_start if user_message_start else None
        conversation_logger.log_user_message(transcript, duration)
        user_message_start = None

    @session.on("agent_speech_committed")
    def on_agent_speech(msg):
        nonlocal bot_message_start
        logger.info(f"[EVENT] agent_speech_committed - type: {type(msg)}, value: {msg}")
        response = str(msg) if msg else ""
        duration = time.time() - bot_message_start if bot_message_start else None
        conversation_logger.log_bot_message(response, duration)
        bot_message_start = None

    @session.on("user_started_speaking")
    def on_user_started():
        nonlocal user_message_start
        logger.info("[EVENT] user_started_speaking")
        user_message_start = time.time()

    @session.on("agent_started_speaking")
    def on_agent_started():
        nonlocal bot_message_start
        logger.info("[EVENT] agent_started_speaking")
        bot_message_start = time.time()

    # Also try alternative event names
    @session.on("user_transcript")
    def on_user_transcript(msg):
        logger.info(f"[EVENT] user_transcript: {msg}")
        conversation_logger.log_user_message(str(msg), None)

    @session.on("agent_response")
    def on_agent_response(msg):
        logger.info(f"[EVENT] agent_response: {msg}")
        conversation_logger.log_bot_message(str(msg), None)

    logger.info("Event handlers registered successfully")

    # To use a realtime model instead of a voice pipeline, use the following session setup instead.
    # (Note: This is for the OpenAI Realtime API. For other providers, see https://docs.livekit.io/agents/models/realtime/))
    # 1. Install livekit-agents[openai]
    # 2. Set OPENAI_API_KEY in .env.local
    # 3. Add `from livekit.plugins import openai` to the top of this file
    # 4. Use the following session setup instead of the version above
    # session = AgentSession(
    #     llm=openai.realtime.RealtimeModel(voice="marin")
    # )

    # # Add a virtual avatar to the session, if desired
    # # For other providers, see https://docs.livekit.io/agents/models/avatar/
    # avatar = hedra.AvatarSession(
    #   avatar_id="...",  # See https://docs.livekit.io/agents/models/avatar/plugins/hedra
    # )
    # # Start the avatar and wait for it to join
    # await avatar.start(session, room=ctx.room)

    # Start the session, which initializes the voice pipeline and warms up the models
    await session.start(
        agent=Assistant(instructions=custom_instructions),
        room=ctx.room,
        room_options=room_io.RoomOptions(
            audio_input=room_io.AudioInputOptions(
                noise_cancellation=lambda params: noise_cancellation.BVCTelephony()
                if params.participant.kind == rtc.ParticipantKind.PARTICIPANT_KIND_SIP
                else noise_cancellation.BVC(),
            ),
        ),
    )

    # Only connect if we didn't already connect for metadata check
    if not connected_early:
        logger.info("Connecting to room...")
        await ctx.connect()
    else:
        logger.info("Already connected to room from metadata check")

    # Set up cleanup handler to save logs when session ends
    async def cleanup():
        logger.info("Session ending, saving conversation log...")
        log_file = conversation_logger.end_session()
        logger.info(f"Conversation log saved to: {log_file}")

    # Register cleanup handler
    ctx.add_shutdown_callback(cleanup)


if __name__ == "__main__":
    cli.run_app(server)
