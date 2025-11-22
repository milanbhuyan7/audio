import { NextResponse } from 'next/server';
import { AccessToken, type AccessTokenOptions, type VideoGrant } from 'livekit-server-sdk';
import { RoomConfiguration } from '@livekit/protocol';

type ConnectionDetails = {
  serverUrl: string;
  roomName: string;
  participantName: string;
  participantToken: string;
};

// NOTE: you are expected to define the following environment variables in `.env.local`:
const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;

// don't cache the results
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    if (LIVEKIT_URL === undefined) {
      throw new Error('LIVEKIT_URL is not defined');
    }
    if (API_KEY === undefined) {
      throw new Error('LIVEKIT_API_KEY is not defined');
    }
    if (API_SECRET === undefined) {
      throw new Error('LIVEKIT_API_SECRET is not defined');
    }

    // Parse agent configuration from request body
    const body = await req.json();
    const agentName: string = body?.room_config?.agents?.[0]?.agent_name;
    const agentConfig = body?.agent_config || {};

    console.log('API Route - Received agent config:', JSON.stringify(agentConfig, null, 2));

    // Generate participant token
    const participantName = 'user';
    const participantIdentity = `voice_assistant_user_${Math.floor(Math.random() * 10_000)}`;
    const roomName = `voice_assistant_room_${Math.floor(Math.random() * 10_000)}`;

    const participantToken = await createParticipantToken(
      { identity: participantIdentity, name: participantName },
      roomName,
      agentName,
      agentConfig
    );

    // Return connection details
    const data: ConnectionDetails = {
      serverUrl: LIVEKIT_URL,
      roomName,
      participantToken: participantToken,
      participantName,
    };
    const headers = new Headers({
      'Cache-Control': 'no-store',
    });
    return NextResponse.json(data, { headers });
  } catch (error) {
    if (error instanceof Error) {
      console.error(error);
      return new NextResponse(error.message, { status: 500 });
    }
  }
}

function createParticipantToken(
  userInfo: AccessTokenOptions,
  roomName: string,
  agentName?: string,
  agentConfig?: any
): Promise<string> {
  // Add agent config to participant metadata so it can be read by the agent
  const participantMetadata = agentConfig && Object.keys(agentConfig).length > 0
    ? JSON.stringify(agentConfig)
    : undefined;

  const at = new AccessToken(API_KEY, API_SECRET, {
    ...userInfo,
    ttl: '15m',
    metadata: participantMetadata,
  });
  const grant: VideoGrant = {
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishData: true,
    canSubscribe: true,
  };
  at.addGrant(grant);

  // Set agent attributes with configuration
  const agentAttributes: any = {};
  if (agentConfig.instructions) {
    agentAttributes.agent_instructions = agentConfig.instructions;
  }
  if (agentConfig.voice) {
    agentAttributes.agent_voice = agentConfig.voice;
  }
  if (agentConfig.language) {
    agentAttributes.agent_language = agentConfig.language;
  }
  if (agentConfig.llm_model) {
    agentAttributes.agent_llm_model = agentConfig.llm_model;
  }

  console.log('API Route - Setting agent attributes:', JSON.stringify(agentAttributes, null, 2));

  const agentMetadata = Object.keys(agentAttributes).length > 0 ? JSON.stringify(agentAttributes) : undefined;
  console.log('API Route - Agent metadata JSON string:', agentMetadata);

  // Always set room configuration with metadata, even if no specific agent name
  const roomConfigOptions: any = {
    metadata: agentMetadata,
  };

  // If agentName is specified, add agent dispatch configuration
  if (agentName) {
    roomConfigOptions.agents = [{
      agentName,
      metadata: agentMetadata,
    }];
  }

  at.roomConfig = new RoomConfiguration(roomConfigOptions);
  console.log('API Route - RoomConfiguration set');

  return at.toJwt();
}
