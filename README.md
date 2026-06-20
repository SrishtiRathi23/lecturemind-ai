# LectureMind AI

An agentic pipeline that converts a lecture audio recording into structured study notes, a quiz, and flashcards — built solo for [course/event name].

## Problem

Students miss key points during lectures because it's hard to listen and write notes at the same time. Existing transcription tools dump a wall of raw text; they don't produce something actually study-ready.

## What makes this agentic (not just three API calls in a row)

Most "AI pipeline" student projects are a fixed sequence: call API 1, pass the output to API 2, pass that to API 3. This project has one genuine decision point: after transcription, a **Quality Check Agent** evaluates each audio chunk's transcript and decides whether to pass it forward, retry it, or — after a capped number of retries — flag it for manual review instead of looping forever. That conditional routing, implemented as a LangGraph state graph with a real conditional edge, is what separates an agent system from a script with extra steps.

## Architecture

```
Audio upload
    │
    ▼
[Local preprocessing — pydub]
  - normalize to mono 16kHz
  - trim silence
  - chunk into ~5-min segments (stays under Groq's file size limit)
    │
    ▼
┌─────────────────────────────────────────────┐
│              LangGraph pipeline               │
│                                                │
│  Transcription Agent (Groq whisper-large-v3)  │
│         │                                     │
│         ▼                                     │
│  Quality Check Agent ──(retry)──┐             │
│         │ (pass)                │             │
│         ▼                       │             │
│  Assemble transcript  <─────────┘             │
│         │                                     │
│         ▼                                     │
│  Structuring Agent  (Groq llama-3.3-70b)      │
│         │                                     │
│         ▼                                     │
│  Quiz Agent          (Groq llama-3.3-70b)     │
│         │                                     │
│         ▼                                     │
│  Flashcard Agent     (Groq llama-3.3-70b)     │
└─────────────────────────────────────────────┘
    │
    ▼
FastAPI response → frontend renders notes / quiz / flashcards
```

## Why Groq specifically

- `whisper-large-v3` for transcription and `llama-3.3-70b-versatile` for generation are both available on Groq's **free tier**, no paid API needed.
- Groq's inference hardware (LPUs) makes both calls noticeably faster than running the equivalent open-weight models locally on a CPU — which matters when chunking a long lecture into multiple sequential transcription calls.

## Why local preprocessing instead of doing everything via API

- Groq's audio endpoint caps file size (~25MB). A full lecture recording needs to be split first — that's a local job (`pydub`), not an API job.
- Trimming silence before transcription means we're not paying transcription "cost" (time, tokens downstream) on dead air.
- This is a deliberate compute placement decision, not a default — local for cheap deterministic processing, API for anything requiring an actual model.

## Stack

| Layer | Tech |
|---|---|
| Orchestration | LangGraph |
| LLM / STT | Groq (`whisper-large-v3`, `llama-3.3-70b-versatile`) |
| Audio preprocessing | pydub + ffmpeg (Auto-located via WinGet) |
| Backend | FastAPI |
| Frontend | React (Vite, plain CSS) |

## Running locally

### 1. FFmpeg Setup (Prerequisite)
Since `pydub` processes audio files locally, `ffmpeg` is required. On Windows, you can install it easily using:
```powershell
winget install Gyan.FFmpeg
```
*Note: Our backend `audio_utils.py` contains custom logic to auto-locate this WinGet installation, so you don't even need to restart your terminal session or manually edit your system PATH environment variables.*

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # Add your free Groq API key from console.groq.com/keys
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React frontend will be available at `http://localhost:5173`. It connects to the FastAPI backend at `http://localhost:8000` automatically.

## Known limitations (be ready to discuss these — they're the honest version, not the demo-day version)

- **Heuristic Quality Check**: The Quality Check Agent flags retries based on transcript word count relative to chunk length (e.g. empty or suspiciously short). It's a heuristic, not a semantic check — it won't catch a transcript that's fluent but incorrect. A stronger version would ask the LLM itself to judge transcript coherence against the audio duration.
- **Frail JSON parsing**: Quiz/flashcard JSON parsing has custom fallback blocks to strip markdown fences, but no schema validation library (e.g., Pydantic) yet — worth adding before calling this production-grade.
- **Stateless/No Persistence**: Each request is stateless. Uploaded audio files are preprocessed, sent to Groq, and results are returned immediately without database persistence.
- **Development CORS**: CORS is open (`allow_origins=["*"]`) for local testing. It must be locked down to specific domains before any deployment.

## Possible extensions

- Deploy backend to Cloud Run
- Add Pydantic schema verification for quiz and flashcard outputs
- Swap the word-count heuristic in the Quality Check Agent for an LLM-judged coherence check
- Add authentication and database persistence (e.g., PostgreSQL or Supabase) to save history
