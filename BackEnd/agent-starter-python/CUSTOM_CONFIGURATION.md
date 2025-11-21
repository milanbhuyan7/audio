# Frontend-Configurable Agent Prompts

This guide explains how to customize the voice agent's behavior, personality, voice, and language from your frontend application.

## Overview

The agent now supports **dynamic configuration** via room metadata. This allows your frontend to customize:

- **Agent Instructions** (personality, behavior, role)
- **Voice Selection** (TTS voice ID)
- **Language** (STT language for transcription)

This is set **per-room**, meaning different users or sessions can have different agent configurations.

---

## How It Works

When creating a LiveKit room from your frontend, you can pass custom metadata that the agent will read and apply when it joins the room.

### Configuration Flow

```
Frontend → Room Metadata → LiveKit Cloud → Agent → Custom Behavior
```

1. **Frontend** sets room metadata when creating/joining
2. **LiveKit Cloud** stores this metadata
3. **Agent** reads metadata from `ctx.room.metadata_dict`
4. **Agent** applies custom configuration to the session

---

## Configuration Options

### 1. Agent Instructions (Personality/Prompt)

**Metadata Key**: `agent_instructions`
**Type**: String
**Default**: Friendly, helpful assistant

**Example Values**:
```
"You are a customer support agent for Acme Corp. Be professional and help users with their orders."

"You are a medical appointment scheduler. Be empathetic and efficient."

"You are a fun party DJ bot. Be energetic and use casual language."
```

### 2. Voice Selection

**Metadata Key**: `agent_voice`
**Type**: String (Cartesia voice ID)
**Default**: `"9626c31c-bec5-4cca-baa8-f8ba9e84c8bc"`

**Available Voices**: See [Cartesia Voice Library](https://docs.livekit.io/agents/models/tts/plugins/cartesia/#voice-selection)

### 3. Language

**Metadata Key**: `agent_language`
**Type**: String (ISO language code)
**Default**: `"en"` (English)

**Supported Languages**:
- `en` - English
- `es` - Spanish
- `fr` - French
- `de` - German
- `it` - Italian
- `pt` - Portuguese
- `hi` - Hindi
- `ja` - Japanese
- `ko` - Korean
- `zh` - Chinese
- Many more (see AssemblyAI docs)

---

## Frontend Implementation

### JavaScript/TypeScript (React, Next.js, etc.)

#### Example 1: Basic Custom Instructions

```typescript
import { LiveKitClient } from '@livekit/client';

// Create a room with custom agent instructions
const room = new Room();

const roomMetadata = {
  agent_instructions: "You are a sales assistant for TechGadgets Inc. Help users find the perfect product and answer questions about pricing and features. Be enthusiastic and knowledgeable about technology."
};

await room.connect(livekitUrl, token, {
  // Pass metadata when connecting
  roomOptions: {
    metadata: JSON.stringify(roomMetadata)
  }
});
```

#### Example 2: Complete Configuration

```typescript
interface AgentConfig {
  agent_instructions?: string;
  agent_voice?: string;
  agent_language?: string;
}

const agentConfig: AgentConfig = {
  agent_instructions: `You are a fitness coach named Alex.
    You help users track their workouts and provide motivation.
    Be encouraging, positive, and knowledgeable about exercise.
    Keep responses brief since users may be mid-workout.`,
  agent_voice: "a8a1eb38-5f15-4c30-89bd-0c5a02a5b21f", // Energetic voice
  agent_language: "en"
};

// Method 1: Set during room creation (backend)
const roomOptions = {
  name: roomName,
  metadata: JSON.stringify(agentConfig)
};

const room = await livekitClient.createRoom(roomOptions);

// Method 2: Update existing room metadata
await livekitClient.updateRoomMetadata(roomName, JSON.stringify(agentConfig));
```

#### Example 3: User-Selectable Configuration

```typescript
import { useState } from 'react';

function VoiceAgentConfig() {
  const [instructions, setInstructions] = useState('');
  const [voice, setVoice] = useState('default');
  const [language, setLanguage] = useState('en');

  const startAgent = async () => {
    const agentConfig = {
      agent_instructions: instructions || undefined, // Use default if empty
      agent_voice: voice === 'default' ? undefined : voice,
      agent_language: language
    };

    // Create room with custom config
    const response = await fetch('/api/create-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metadata: agentConfig
      })
    });

    const { token, roomName } = await response.json();

    // Connect to room
    await room.connect(livekitUrl, token);
  };

  return (
    <div>
      <h2>Customize Your AI Assistant</h2>

      <label>Agent Personality:</label>
      <textarea
        value={instructions}
        onChange={(e) => setInstructions(e.target.value)}
        placeholder="Describe how the agent should behave..."
        rows={4}
      />

      <label>Voice:</label>
      <select value={voice} onChange={(e) => setVoice(e.target.value)}>
        <option value="default">Default (Friendly)</option>
        <option value="a8a1eb38-5f15-4c30-89bd-0c5a02a5b21f">Energetic</option>
        <option value="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc">Professional</option>
        <option value="d4ac2d52-f890-443c-85b9-504d81afa866">Calm</option>
      </select>

      <label>Language:</label>
      <select value={language} onChange={(e) => setLanguage(e.target.value)}>
        <option value="en">English</option>
        <option value="es">Spanish</option>
        <option value="fr">French</option>
        <option value="de">German</option>
        <option value="hi">Hindi</option>
      </select>

      <button onClick={startAgent}>Start Agent</button>
    </div>
  );
}
```

### Python (Backend API)

```python
from livekit import api

# Initialize LiveKit API client
lk_api = api.LiveKitAPI(
    url=LIVEKIT_URL,
    api_key=LIVEKIT_API_KEY,
    api_secret=LIVEKIT_API_SECRET
)

# Create room with custom agent config
agent_config = {
    "agent_instructions": "You are a customer support agent. Be helpful and professional.",
    "agent_voice": "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",
    "agent_language": "en"
}

room = await lk_api.room.create_room(
    api.CreateRoomRequest(
        name="support_room_123",
        metadata=json.dumps(agent_config)
    )
)
```

### Flutter/Dart

```dart
import 'package:livekit_client/livekit_client.dart';
import 'dart:convert';

Future<void> connectWithCustomAgent() async {
  final room = Room();

  final agentConfig = {
    'agent_instructions': 'You are a travel guide. Help users plan their trips.',
    'agent_voice': 'a8a1eb38-5f15-4c30-89bd-0c5a02a5b21f',
    'agent_language': 'en'
  };

  // This would typically be done on your backend when creating the room
  // Then pass the token to your Flutter app
  await room.connect(
    livekitUrl,
    token,
    roomOptions: RoomOptions(
      metadata: jsonEncode(agentConfig)
    ),
  );
}
```

---

## Use Cases & Examples

### Use Case 1: Multi-Language Support

```typescript
// Detect user's preferred language
const userLanguage = navigator.language.split('-')[0]; // 'en', 'es', 'fr', etc.

const config = {
  agent_language: userLanguage,
  agent_instructions: `You are a helpful assistant. Respond in ${userLanguage}.`
};
```

### Use Case 2: Role-Based Agents

```typescript
const roles = {
  sales: {
    agent_instructions: "You are a sales representative. Be persuasive and highlight product benefits.",
    agent_voice: "energetic-voice-id"
  },
  support: {
    agent_instructions: "You are technical support. Be patient and solve problems step-by-step.",
    agent_voice: "calm-voice-id"
  },
  receptionist: {
    agent_instructions: "You are a receptionist. Be professional and help with scheduling.",
    agent_voice: "professional-voice-id"
  }
};

// Select role based on user's need
const selectedRole = roles.support;
```

### Use Case 3: Personalized Assistants

```typescript
// Load user preferences from database
const userPrefs = await fetchUserPreferences(userId);

const config = {
  agent_instructions: `You are ${userPrefs.agentName}, a personal assistant for ${userPrefs.userName}.
    Their interests include: ${userPrefs.interests.join(', ')}.
    Communication style: ${userPrefs.communicationStyle}.`,
  agent_voice: userPrefs.preferredVoice,
  agent_language: userPrefs.language
};
```

### Use Case 4: Context-Aware Agents

```typescript
// E-commerce example
const productContext = {
  agent_instructions: `You are a shopping assistant. The user is currently viewing: ${currentProduct.name}.
    Price: $${currentProduct.price}
    Category: ${currentProduct.category}
    Help them decide if this product is right for them.`,
  agent_language: "en"
};
```

---

## API Reference

### Room Metadata Format

The room metadata should be a **JSON string** with these optional keys:

```typescript
interface RoomMetadata {
  agent_instructions?: string;  // Custom system prompt
  agent_voice?: string;          // Cartesia voice ID
  agent_language?: string;       // ISO language code
}

// Set as JSON string
const metadata = JSON.stringify(roomMetadata);
```

### Setting Metadata

#### Option 1: During Room Creation (Recommended)

```typescript
// Backend API call
const room = await livekit.createRoom({
  name: "my_room",
  metadata: JSON.stringify(config)
});
```

#### Option 2: Update Existing Room

```typescript
// Update metadata after room is created
await livekit.updateRoomMetadata(
  roomName,
  JSON.stringify(config)
);
```

**Note**: Updating metadata after the agent has joined won't affect the current session. The agent reads metadata when it first joins the room.

---

## Best Practices

### 1. Instructions Writing

**Good Instructions**:
```
You are a medical appointment scheduler for HealthCare Plus.
Be empathetic and professional. Ask for patient name, preferred date,
and reason for visit. Confirm appointments clearly.
```

**Avoid**:
```
Help users // Too vague
You must follow these 50 rules... // Too complex
Be nice :) // Emojis (unless specifically desired)
```

### 2. Security Considerations

**Never include in instructions**:
- API keys or secrets
- Sensitive business logic
- Personal user data that should be fetched dynamically

**Instead, use function tools** for sensitive operations.

### 3. Performance

- **Keep instructions concise**: Shorter prompts = faster responses
- **Use default values**: Only override when necessary
- **Test variations**: Different instructions can affect latency

### 4. Testing

Always test custom configurations with:
```bash
# Run agent tests with custom config
uv run pytest tests/test_agent.py
```

---

## Debugging

### View Applied Configuration

The agent logs the configuration on startup:

```
INFO: Starting agent with custom config:
  instructions='custom',
  voice=a8a1eb38-5f15-4c30-89bd-0c5a02a5b21f,
  language=es
```

Check your agent logs to verify the configuration was applied.

### Common Issues

| Issue | Solution |
|-------|----------|
| Agent uses default behavior | Check room metadata is set before agent joins |
| Voice doesn't change | Verify voice ID is valid Cartesia voice |
| Wrong language | Ensure language code is supported by AssemblyAI |
| Instructions too long | Keep under ~500 tokens for best performance |

### Testing Locally

```bash
# Start agent in dev mode
uv run python src/agent.py dev

# In another terminal, create a room with custom metadata
# Then connect via your frontend
```

---

## Advanced: Dynamic Instructions

For truly dynamic behavior, you can include **template variables** in instructions:

```typescript
const userName = "Alice";
const currentTime = new Date().toLocaleTimeString();

const config = {
  agent_instructions: `You are a personal assistant for ${userName}.
    The current time is ${currentTime}.
    Greet them by name and be aware of the time of day.`
};
```

Or fetch context from your database:

```typescript
const userContext = await db.users.findOne({ id: userId });

const config = {
  agent_instructions: `You are assisting ${userContext.name}.
    Their account tier: ${userContext.tier}
    Previous issues: ${userContext.recentIssues}
    Be aware of their history when helping.`
};
```

---

## Migration Guide

### Upgrading from Static Configuration

**Before** (static in code):
```python
# src/agent.py
class Assistant(Agent):
    def __init__(self):
        super().__init__(instructions="You are a helpful assistant.")
```

**After** (dynamic from frontend):
```python
# src/agent.py (now supports both)
class Assistant(Agent):
    def __init__(self, instructions=None):
        super().__init__(
            instructions=instructions or DEFAULT_INSTRUCTIONS
        )
```

Your existing code continues to work with defaults, but you can now override from the frontend.

---

## Examples Repository

Complete working examples:

- [React Example](https://github.com/livekit-examples/agent-starter-react)
- [Flutter Example](https://github.com/livekit-examples/agent-starter-flutter)
- [React Native Example](https://github.com/livekit-examples/voice-assistant-react-native)

---

## Code Reference

The configuration logic is implemented in `src/agent.py`:

- Lines 23-26: `DEFAULT_INSTRUCTIONS` constant
- Lines 29-33: `Assistant.__init__()` with optional instructions
- Lines 71-77: Metadata extraction and logging
- Line 83: Custom language applied to STT
- Line 90: Custom voice applied to TTS
- Line 121: Custom instructions passed to Assistant

---

## Support

For issues or questions:
- [LiveKit Docs](https://docs.livekit.io/agents/)
- [LiveKit Discord](https://livekit.io/discord)
- [GitHub Issues](https://github.com/livekit-examples/agent-starter-python/issues)

---

**Document Version**: 1.0
**Last Updated**: 2025-11-21
**Compatible with**: LiveKit Agents v1.3.3+
