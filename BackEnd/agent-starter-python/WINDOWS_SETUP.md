# Windows Setup Guide for LiveKit Voice Bot

## Known Issues on Windows

### Console Mode Not Supported
The `console` command has compatibility issues on Windows due to:
1. **Signal handling limitations**: Python's signal module doesn't work properly in background threads on Windows
2. **Character encoding issues**: Windows console defaults to cp1252 encoding which doesn't support emoji characters

**Status**: Console mode is **not currently functional** on Windows

## Working Solutions

### Option 1: Use Dev Mode (Recommended)
Dev mode works perfectly on Windows and is the recommended way to run your agent.

**PowerShell:**
```powershell
.\run_dev.ps1
```

**Or directly:**
```powershell
$env:PYTHONIOENCODING="utf-8"; uv run python src/agent.py dev
```

**What dev mode does:**
- Starts the agent worker and waits for connections
- Watches your `src/` directory for file changes and auto-reloads
- Works with frontends (web, mobile) and telephony (SIP)
- Fully functional on Windows

### Option 2: Use LiveKit Playground
Once your agent is running in dev mode, you can test it using:
1. **LiveKit Cloud Playground**: Visit your LiveKit Cloud dashboard and use the built-in playground
2. **Connect a frontend**: Use one of the LiveKit frontend starters:
   - [React/Next.js](https://github.com/livekit-examples/agent-starter-react)
   - [React Native](https://github.com/livekit-examples/voice-assistant-react-native)
   - [Flutter](https://github.com/livekit-examples/agent-starter-flutter)
   - [iOS/macOS](https://github.com/livekit-examples/agent-starter-swift)
   - [Android](https://github.com/livekit-examples/agent-starter-android)

### Option 3: Use WSL (Windows Subsystem for Linux)
For full console mode support including voice testing, use WSL:
```bash
# In WSL terminal
uv run python src/agent.py console
```

## Quick Start Scripts

### PowerShell Scripts (Recommended for Windows)
- `.\run_dev.ps1` - Start agent in dev mode

### Batch Scripts (Alternative)
- `.\run_dev.bat` - Start agent in dev mode

## Testing Your Agent

### Method 1: Dev Mode + Frontend (Best for Windows)
1. Start your agent:
   ```powershell
   .\run_dev.ps1
   ```

2. In a separate terminal, start a frontend (e.g., React):
   ```powershell
   cd path\to\agent-starter-react
   npm run dev
   ```

3. Open your browser and interact with your voice bot

### Method 2: Dev Mode + LiveKit Playground
1. Start your agent in dev mode
2. Go to your LiveKit Cloud dashboard
3. Use the Playground to connect to your agent
4. Test voice interactions directly in the browser

### Method 3: Use WSL for Full Local Testing
```bash
# Install WSL first if you haven't
wsl --install

# Then in WSL
uv run python src/agent.py console
```

## Environment Configuration

Your `.env.local` file should include:
```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret
PYTHONIOENCODING=utf-8
```

## Troubleshooting

### Issue: "signal only works in main thread" error
**Solution**: Don't use console mode on Windows. Use dev mode instead.

### Issue: Emoji characters cause crashes
**Solution**: The scripts automatically set `PYTHONIOENCODING=utf-8`. This is already configured in your `.env.local`.

### Issue: PowerShell won't run .ps1 scripts
**Solution**: Enable script execution:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## Next Steps

1. **Start your agent in dev mode**: `.\run_dev.ps1`
2. **Choose a frontend**: Pick from the options above
3. **Test your voice bot**: Connect through the frontend or playground
4. **Customize your agent**: Edit `src/agent.py` to add your own logic

## Getting Help

- [LiveKit Agents Documentation](https://docs.livekit.io/agents/)
- [LiveKit Discord Community](https://livekit.io/discord)
- [GitHub Issues](https://github.com/livekit-examples/agent-starter-python/issues)
