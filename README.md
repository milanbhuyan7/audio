# Low-Latency Real-Time Voice AI Agent

## OBJECTIVE

Prototype a low-latency, real-time voice AI agent with end-to-end latency **≤ 2 seconds** (audio input → audio output) that:

- Accepts streamed audio input
- Performs streaming STT (partial transcripts early)
- Routes text through an LLM with tool-calling
- Executes a real audio playback tool
- Produces TTS audio output with minimal delay
- Is fully async, concurrency-safe, and Dockerized
- Exposes a minimal API extensible to production

---

## PART 1 – CORE SYSTEM

The Python service:

- **Streams audio input** (real or simulated)
- **Emits partial transcripts** via STT
- **Sends transcripts to an LLM** with tool-calling support
- **Executes the required tool**
  - **Play Audio:** triggers immediate audio playback to the client as a side-effect
- **Streams TTS audio output** with minimal delay
- **Logs per-stage latency** (STT, LLM, tool, TTS)
- **Logs and exposes** estimated cost per turn and per conversation (STT, LLM, TTS)
- **Handles** timeouts, disconnects, and cancellations correctly

---

## PART 2 – API (FastAPI)

### Required Endpoints

| Endpoint | Description |
|----------|-------------|
| **WebSocket: `/ws/talk`** | Bidirectional streaming (audio + JSON frames). Supports multiple concurrent sessions. |
| **GET `/health`** | Health check. Response: `{ "status": "ok" }` |
| **GET `/metrics`** | Active sessions, average end-to-end latency, estimated cost per turn and per conversation (broken down by STT / LLM / TTS; logged and exposed). |

---

## PART 3 – DEPLOYMENT

- **Dockerfile** with all dependencies
- App runs with **one command** after cloning
- **No platform-specific dependencies**
- Runs on **Windows, macOS, Linux**

---

## PART 4 – OBSERVABILITY & COST VISIBILITY

- Structured logging
- Clean session teardown on disconnect
- Logged and exposed **per-turn** and **per-conversation** cost estimation

---

## PART 5 – DOCUMENTATION

This README includes:

- **Build & run instructions** (below)
- **Streaming and concurrency model** – how audio and events flow and how multiple sessions are handled
- **Techniques used to maintain ≤ 2s end-to-end latency** – e.g. streaming STT/TTS, aggressive endpointing, low TTS latency settings, short LLM instructions
- **Rationale for STT, LLM, and TTS choices** – e.g. streaming APIs, low-latency options, tool-calling support
- **Method used to estimate, log, and expose cost** – per-turn and per-conversation, broken down by STT (per character), LLM (per token), TTS (per character); logged and exposed via `/metrics`
- **One failure scenario and expected behavior** – e.g. client disconnect: session tears down cleanly, resources released, no orphaned state

---

## Build & Run Instructions

### Prerequisites

- **Docker** (and Docker Compose) to run locally with one command
- **Environment:** Create `BackEnd/agent-starter-python/.env.local` with at least `ELEVENLABS_API_KEY=your_key`. Copy from `BackEnd/agent-starter-python/.env.example` if needed.

### Run locally with Docker (one command, backend + test UI)

From the **repository root**:

```bash
docker compose up --build
```

This builds and runs both the **voice API server** and the **frontend** so you can test in the browser. When ready:

- **Test UI (frontend):** [http://localhost:3000/voicebot](http://localhost:3000/voicebot)
- **Backend health:** [http://localhost:8080/health](http://localhost:8080/health)
- **Backend metrics:** [http://localhost:8080/metrics](http://localhost:8080/metrics)
- **WebSocket:** `ws://localhost:8080/ws/`

Works on Windows, macOS, and Linux.

### Run backend only (Docker, no Compose)

```bash
cd BackEnd/agent-starter-python
docker build -t voice-agent --target server .
docker run --env-file .env.local -p 8080:8080 voice-agent
```

### Run locally (development, no Docker)

```bash
cd BackEnd/agent-starter-python
uv sync
# Ensure .env.local exists with ELEVENLABS_API_KEY
uv run python src/elevenlabs_server.py
# Or for the full agent: uv run python src/agent.py download-files && uv run python src/agent.py dev
```

To run only the backend in Docker (no frontend), use the backend-only commands above. For frontend dev without Docker, see `FrontEnd/agent-starter-react/agent-starter-react/README.md`.

---

## Streaming and Concurrency Model

- **Audio in:** Streamed from client over WebSocket (or equivalent); chunks are sent to STT as they arrive.
- **STT:** Streaming STT returns partial transcripts early; final transcript is sent to the LLM when the user turn is committed.
- **LLM:** Receives transcript, may call tools (e.g. Play Audio); response text is streamed to TTS.
- **TTS:** Streams audio back to the client with minimal buffering (low-latency mode).
- **Concurrency:** Multiple sessions are isolated; each has its own pipeline and cleanup on disconnect.

---

## Techniques for ≤ 2s End-to-End Latency

- **Streaming STT** – partial results and fast finalization (tuned endpointing).
- **Short, strict LLM instructions** – e.g. one short sentence, speed over detail.
- **TTS latency settings** – e.g. streaming with minimal latency (e.g. `streaming_latency=4` or equivalent).
- **Turn detection** – low endpointing delays so the system commits quickly and starts LLM/TTS sooner.
- **Async throughout** – no blocking on I/O; pipeline stages run concurrently where possible.

---

## STT, LLM, and TTS Rationale

- **STT:** Chosen for streaming, low latency, and reliability (e.g. word-level or partial results).
- **LLM:** Chosen for tool-calling (e.g. Play Audio), streaming responses, and low perceived latency.
- **TTS:** Chosen for streaming output and configurable latency (e.g. “lowest latency” or “balanced” mode).

---

## Cost Estimation (Per Turn and Per Conversation)

- **STT:** Estimated from character or duration usage and provider’s per-character or per-minute rate.
- **LLM:** Estimated from input/output token counts and provider’s per-token rates.
- **TTS:** Estimated from output character count and provider’s per-character rate.

Rates are configurable via environment variables. Per-turn and per-conversation totals are **logged** (e.g. structured logs) and **exposed** via **GET `/metrics`** (e.g. cost breakdown by STT / LLM / TTS).

---

## Failure Scenario: Client Disconnect

- **Scenario:** User closes the browser or loses connection mid-session.
- **Expected behavior:** The server detects the disconnect, tears down the session cleanly (cancels in-flight STT/LLM/TTS work), releases resources, and logs session end. No orphaned connections or leaked state. Subsequent `/metrics` reflect the reduced active session count.

---

## Demo Video (Required)

A short **demo video (3–5 minutes)** should show:

- Service startup via Docker
- A live or simulated voice interaction
- Evidence of streaming behavior (partial STT and early TTS)
- Invocation of the audio playback tool
- `/metrics` output including latency and cost

**Requirements:** Screen recording with audio; single take preferred.

**Link:** https://screenrec.com/share/yA79B0m5VX

---

## Deliverables

- Python code for the streaming voice agent
- FastAPI service with `/ws/talk`, `/health`, `/metrics`
- Dockerfile
- README with design rationale (this document)
- Demo video link (see above)

---

## Evaluation Criteria

- **End-to-end latency ≤ 2s** (primary)
- Streaming & async design quality
- Correctness under concurrency
- Tool-calling implementation quality
- Cost awareness and estimation clarity
- Production readiness & observability
- Code quality and maintainability
# audio
