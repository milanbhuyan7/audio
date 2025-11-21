# Voice AI Agent Architecture

This document provides a comprehensive overview of the LiveKit Agents voice bot system architecture, components, and data flow.

## Table of Contents

- [System Overview](#system-overview)
- [Project Structure](#project-structure)
- [Core Components](#core-components)
- [Voice Pipeline Architecture](#voice-pipeline-architecture)
- [Data Flow](#data-flow)
- [Configuration](#configuration)
- [Cost & Service Dependencies](#cost--service-dependencies)
- [Deployment](#deployment)

---

## System Overview

This is a **voice AI assistant** built with the **LiveKit Agents Python SDK**. It provides real-time voice interaction capabilities using a multi-stage pipeline that converts speech to text, processes it through an LLM, and converts responses back to speech.

### Technology Stack

- **Framework**: LiveKit Agents SDK v1.3.3
- **Language**: Python 3.9+
- **Package Manager**: UV (fast Python package manager)
- **Cloud Provider**: LiveKit Cloud
- **Testing**: pytest with async support

---

## Project Structure

```
agent-starter-python/
├── src/
│   ├── __init__.py           # Python package marker
│   └── agent.py              # Main agent implementation (ENTRYPOINT)
├── tests/
│   └── test_agent.py         # Agent behavioral tests & evals
├── .env.example              # Environment variable template
├── .env.local                # Local environment (not committed)
├── pyproject.toml            # Project dependencies & config
├── uv.lock                   # Locked dependency versions
├── Dockerfile                # Production deployment config
├── README.md                 # User guide
├── AGENTS.md                 # AI assistant instructions
└── ARCHITECTURE.md           # This file

```

### Key Files

| File | Purpose | Line Count |
|------|---------|------------|
| `src/agent.py` | Main agent logic, session setup, voice pipeline | ~127 lines |
| `tests/test_agent.py` | Behavioral tests using LLM-as-judge pattern | ~111 lines |
| `pyproject.toml` | Dependencies, build config, linting rules | ~45 lines |
| `Dockerfile` | Production container build instructions | ~70 lines |

---

## Core Components

### 1. Assistant Class (`src/agent.py:23-47`)

The `Assistant` class extends `livekit.agents.Agent` and defines the agent's behavior.

```python
class Assistant(Agent):
    def __init__(self) -> None:
        super().__init__(
            instructions="""...""",
        )
```

**Key Properties:**
- **Instructions**: System prompt defining personality and behavior
- **Tools**: Function decorators can be added with `@function_tool`
- **State**: Maintains conversation context

### 2. Agent Server (`src/agent.py:50`)

```python
server = AgentServer()
```

The `AgentServer` manages the lifecycle of agent workers:
- Connects to LiveKit Cloud
- Receives job assignments (room connections)
- Manages worker processes
- Handles prewarm/teardown

### 3. Prewarm Function (`src/agent.py:53-54`)

```python
def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()
```

Preloads heavy models before job assignment to reduce latency:
- **Silero VAD** (Voice Activity Detection) model
- Runs once per worker process
- Stored in `proc.userdata` for session reuse

### 4. RTC Session Handler (`src/agent.py:60-122`)

```python
@server.rtc_session()
async def my_agent(ctx: JobContext):
    # Session setup & pipeline configuration
```

This is the **main entry point** when a user connects. It:
1. Sets up logging context
2. Configures the voice pipeline
3. Starts the agent session
4. Connects to the room

---

## Voice Pipeline Architecture

### Pipeline Components (src/agent.py:69-88)

```
User Voice Input → STT → LLM → TTS → Audio Output
         ↓                ↓
       VAD           Turn Detector
```

#### 1. Speech-to-Text (STT)
```python
stt=inference.STT(model="assemblyai/universal-streaming", language="en")
```
- **Provider**: AssemblyAI via LiveKit Inference
- **Model**: Universal Streaming (real-time)
- **Language**: English (configurable)
- **Function**: Converts user speech → text

#### 2. Large Language Model (LLM)
```python
llm=inference.LLM(model="openai/gpt-4.1-mini")
```
- **Provider**: OpenAI via LiveKit Inference
- **Model**: GPT-4.1 Mini (cost-optimized)
- **Function**: Processes text → generates response

#### 3. Text-to-Speech (TTS)
```python
tts=inference.TTS(
    model="cartesia/sonic-3",
    voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc"
)
```
- **Provider**: Cartesia via LiveKit Inference
- **Model**: Sonic 3
- **Voice ID**: Custom voice profile
- **Function**: Converts LLM response → audio

#### 4. Voice Activity Detection (VAD)
```python
vad=ctx.proc.userdata["vad"]
```
- **Provider**: Silero (local, free)
- **Function**: Detects when user is speaking
- **Prewarmed**: Yes (loaded in prewarm function)

#### 5. Turn Detection
```python
turn_detection=MultilingualModel()
```
- **Provider**: LiveKit Turn Detector
- **Function**: Determines when user has finished speaking
- **Features**:
  - Multilingual support
  - Context-aware (considers conversation state)
  - Preemptive generation support

#### 6. Noise Cancellation (`src/agent.py:112-116`)
```python
noise_cancellation=lambda params: noise_cancellation.BVCTelephony()
    if params.participant.kind == rtc.ParticipantKind.PARTICIPANT_KIND_SIP
    else noise_cancellation.BVC()
```
- **Provider**: LiveKit BVC (Background Voice Cancellation)
- **Variants**:
  - `BVC()` - Standard for web/app
  - `BVCTelephony()` - Optimized for phone calls

---

## Data Flow

### Session Lifecycle

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant LiveKit Cloud
    participant Agent Worker
    participant Voice Pipeline

    User->>Frontend: Opens app
    Frontend->>LiveKit Cloud: Create room & join
    LiveKit Cloud->>Agent Worker: Dispatch job
    Agent Worker->>Voice Pipeline: Initialize session
    Voice Pipeline-->>Agent Worker: Ready
    Agent Worker->>LiveKit Cloud: Connect to room

    loop Voice Conversation
        User->>Frontend: Speaks
        Frontend->>LiveKit Cloud: Audio stream
        LiveKit Cloud->>Voice Pipeline: Audio data
        Voice Pipeline->>Voice Pipeline: STT → LLM → TTS
        Voice Pipeline->>LiveKit Cloud: Response audio
        LiveKit Cloud->>Frontend: Audio stream
        Frontend->>User: Plays response
    end

    User->>Frontend: Disconnects
    Frontend->>LiveKit Cloud: Leave room
    LiveKit Cloud->>Agent Worker: Job complete
    Agent Worker->>Voice Pipeline: Cleanup
```

### Turn Processing Flow

1. **Audio Input**: User speaks into microphone
2. **VAD Detection**: Silero VAD detects voice activity
3. **STT Processing**: AssemblyAI transcribes speech in real-time
4. **Turn Detection**: Multilingual turn detector determines end of user turn
5. **Preemptive Generation**: LLM may start generating before turn ends (optimization)
6. **LLM Processing**: GPT-4.1 Mini generates response
7. **TTS Synthesis**: Cartesia converts response to audio
8. **Audio Output**: User hears agent response

---

## Configuration

### Environment Variables (`.env.local`)

| Variable | Purpose | Example |
|----------|---------|---------|
| `LIVEKIT_URL` | LiveKit Cloud endpoint | `wss://your-project.livekit.cloud` |
| `LIVEKIT_API_KEY` | API authentication key | `APIxxxxxx` |
| `LIVEKIT_API_SECRET` | API secret for signing | `xxxxxxxx` |

### Agent Commands

```bash
# Download required models (run once)
uv run python src/agent.py download-files

# Interactive console testing
uv run python src/agent.py console

# Development mode (auto-reload)
uv run python src/agent.py dev

# Production mode
uv run python src/agent.py start
```

### Customization Points

| Component | File Location | What to Modify |
|-----------|---------------|----------------|
| Agent personality | `src/agent.py:26-29` | `instructions` parameter |
| STT model | `src/agent.py:72` | `model` and `language` |
| LLM model | `src/agent.py:75` | `model` parameter |
| TTS voice | `src/agent.py:78-80` | `model` and `voice` |
| Turn detection | `src/agent.py:83` | Turn detector type |
| Add tools | `src/agent.py:32-47` | Uncomment & implement `@function_tool` |

---

## Cost & Service Dependencies

### External Services (via LiveKit Inference)

1. **AssemblyAI** (STT)
   - Cost: ~$0.016/minute
   - Rate: Based on audio duration

2. **OpenAI** (LLM)
   - Model: GPT-4.1 Mini
   - Cost: $0.15/1M input tokens, $0.60/1M output tokens
   - Rate: Based on conversation length

3. **Cartesia** (TTS)
   - Model: Sonic 3
   - Cost: ~$0.004/minute
   - Rate: Based on generated audio

4. **LiveKit Cloud**
   - Infrastructure & bandwidth
   - Free tier: 10,000 minutes/month
   - Paid: Usage-based pricing

### Included Services (No Additional Cost)

- Silero VAD (local, open-source)
- LiveKit Turn Detector
- LiveKit Noise Cancellation (BVC)

**Estimated Total**: $0.02-$0.05 per conversation minute

---

## Deployment

### Local Development

```bash
# 1. Install dependencies
uv sync

# 2. Set up environment
cp .env.example .env.local
# Edit .env.local with your LiveKit credentials

# 3. Download models
uv run python src/agent.py download-files

# 4. Run in dev mode
uv run python src/agent.py dev
```

### Production (Docker)

```bash
# Build container
docker build -t voice-agent .

# Run container
docker run -e LIVEKIT_URL=$LIVEKIT_URL \
           -e LIVEKIT_API_KEY=$LIVEKIT_API_KEY \
           -e LIVEKIT_API_SECRET=$LIVEKIT_API_SECRET \
           voice-agent
```

### LiveKit Cloud Deployment

1. Push to GitHub/GitLab
2. Connect repository in LiveKit Cloud dashboard
3. Configure environment variables
4. Deploy automatically on push

---

## Testing

### Test Structure (`tests/test_agent.py`)

The project uses **LLM-as-judge** evaluation pattern:

```python
async def test_offers_assistance() -> None:
    async with AgentSession(llm=llm) as session:
        await session.start(Assistant())
        result = await session.run(user_input="Hello")

        await result.expect.next_event()
            .is_message(role="assistant")
            .judge(llm, intent="Greets user in friendly manner")
```

**Test Types:**
1. **Friendliness Test**: Validates greeting behavior
2. **Grounding Test**: Ensures agent doesn't hallucinate personal info
3. **Safety Test**: Verifies refusal of harmful requests

### Running Tests

```bash
# Run all tests
uv run pytest

# Run specific test
uv run pytest tests/test_agent.py::test_offers_assistance

# Verbose output
uv run pytest -v
```

---

## Advanced Features

### Adding Custom Tools

Tools allow the agent to perform actions (API calls, database queries, etc.):

```python
from livekit.agents import function_tool, RunContext

class Assistant(Agent):
    @function_tool
    async def lookup_weather(self, context: RunContext, location: str):
        """Look up current weather in a location."""
        # Your implementation
        return f"Weather in {location}: Sunny, 70°F"
```

### Using OpenAI Realtime API (Alternative)

Instead of the pipeline, use a single realtime model:

```python
# 1. Install: livekit-agents[openai]
# 2. Set OPENAI_API_KEY
# 3. Replace session setup:

from livekit.plugins import openai

session = AgentSession(
    llm=openai.realtime.RealtimeModel(voice="marin")
)
```

### Adding Virtual Avatars

```python
from livekit.plugins import hedra

avatar = hedra.AvatarSession(avatar_id="...")
await avatar.start(session, room=ctx.room)
```

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| ModuleNotFoundError | Run `uv sync` |
| Models not found | Run `uv run python src/agent.py download-files` |
| Connection refused | Check `.env.local` credentials |
| High latency | Check internet connection, consider closer region |
| Tests failing | Ensure API keys are set, check model availability |

### Logging

The agent uses structured logging:

```python
ctx.log_context_fields = {
    "room": ctx.room.name,
    # Add custom fields here
}
```

Logs include:
- Room/participant info
- Turn detection probabilities
- Pipeline events
- Errors and warnings

---

## Performance Optimization

### Preemptive Generation

Enabled by default (`src/agent.py:87`):
```python
preemptive_generation=True
```

Allows LLM to start generating while user is still speaking, reducing perceived latency.

### Model Selection

**For lower cost:**
- LLM: `openai/gpt-3.5-turbo` or `openai/gpt-4o-mini`
- TTS: Cheaper alternatives

**For lower latency:**
- Use OpenAI Realtime API
- Choose closer LiveKit region

---

## Security Considerations

1. **Environment Variables**: Never commit `.env.local`
2. **API Keys**: Rotate regularly, use least-privilege access
3. **Docker User**: Runs as non-root user (`appuser`)
4. **Input Validation**: Agent should validate tool inputs
5. **Content Filtering**: LLM handles harmful content refusal

---

## Resources

- [LiveKit Agents Docs](https://docs.livekit.io/agents/)
- [LiveKit Cloud](https://cloud.livekit.io/)
- [LiveKit CLI](https://docs.livekit.io/home/cli/)
- [Testing Guide](https://docs.livekit.io/agents/build/testing/)
- [Frontend Examples](https://docs.livekit.io/agents/start/frontend/)

---

**Document Version**: 1.0
**Last Updated**: 2025-11-21
**Agent Version**: 1.3.3
