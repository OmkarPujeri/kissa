# Kissa

**A story you can talk back to.**

Characters read the story aloud in their own voices. Interrupt any character with a spoken question in Hindi, Hinglish, or English; they reply in character without spoiling what comes next. At the end of a chapter, Kissa checks what you remember and builds a Memory Card you can revisit later.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%26_Storage-3FCF8E?logo=supabase&logoColor=white)

> **Live demo:** [https://kissa-sarvam.vercel.app](https://kissa-sarvam.vercel.app)
>
> **Status:** Phases 0 to 2 deployed. Both hand-reviewed demo stories (*The Lion and the Clever Rabbit* in Devanagari Hinglish and *The Case of the Cold Copper Dish* in English), 36 cached Bulbul v4 Flash clips, the interactive 3-column Studio preview, and the multi-voice reader with prefetch are live. Next up: Pause and ask (Phase 3) and Chapter recall (Phase 4).

---

## Why Kissa?

Most people start audiobooks and stop paying attention, then forget everything a week later. Kissa turns passive listening into a conversation:

- **Multi-voice read-along:** Each character has a distinct voice and colour. The active line is highlighted while the next two segments prefetch.
- **Pause and ask:** Hold the mic (or type if mic access is off), ask a question in Hindi, Hinglish, or English, and hear the character answer.
- **Spoiler guard:** The server only sends story segments up to your current pause point, so characters cannot leak what happens next.
- **Chapter recall & Memory Cards:** After a chapter, answer two short spoken questions for gentle feedback on what you remembered and what you missed, saved locally as a Memory Card.
- **"Before we go on":** On a return visit, a character asks about one missed point before playback resumes.

---

## Sarvam AI Integration

All Sarvam API calls live under [`src/lib/sarvam/`](src/lib/sarvam/) and are strictly server-side:

| Product | Model | Role in Kissa | Module |
|---|---|---|---|
| **Text to Speech** | `bulbul:v4-flash` | Character narration and spoken replies (MP3, Devanagari-aware Hindi/English) | [`src/lib/sarvam/tts.ts`](src/lib/sarvam/tts.ts) |
| **Language Model** | `sarvam-105b` / `sarvam-105b-conversations` | Spoiler-safe character replies, scripting, and recall grading | [`src/lib/sarvam/llm.ts`](src/lib/sarvam/llm.ts) |
| **Speech to Text** | `saaras:v4` (`codemix`) | Transcribes spoken questions and recall answers in Hindi, Hinglish, and English | [`src/lib/sarvam/stt.ts`](src/lib/sarvam/stt.ts) |

Shared fetch, retries/backoff on `429`/`503`, and credit-exhaustion (`402`) handling live in [`src/lib/sarvam/client.ts`](src/lib/sarvam/client.ts).

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js)<br/>Audio queue, MediaRecorder, localStorage"]
  API["Next.js API Routes<br/>Server-only secrets"]
  Sarvam["Sarvam AI<br/>Bulbul v4 Flash · Sarvam 105B · Saaras v4"]
  DB["Supabase<br/>Postgres (RLS enabled) + Audio Storage"]

  Browser <--> API
  API <--> Sarvam
  API <--> DB
```

- **No microphone audio is stored.** Recordings are streamed for transcription and discarded.
- **Row Level Security** is enabled on every Supabase table with no public policies; only the server-side service role key reads or writes.
- **Audio caching** keys synthesized clips by `sha256(model|speaker|language|pace|text)` so repeated demo plays stay fast and cheap.

---

## Project Structure

```text
kissa/
├── docs/
│   ├── REQUIREMENTS.md        # Product scope, features, Sarvam API reference
│   ├── DESIGN.md              # Visual tokens, UX states, architecture, core flows
│   └── FILE_STRUCTURE.md      # Target layout and engineering rules
├── scripts/
│   └── smoke-test.ts          # Live check: Sarvam 105B → Bulbul v4 Flash → Saaras v4
├── src/
│   ├── app/                   # Next.js App Router shell
│   └── lib/sarvam/
│       ├── client.ts          # HTTP wrapper, retries, error handling
│       ├── llm.ts             # sarvam-105b / sarvam-105b-conversations
│       ├── stt.ts             # saaras:v4 (codemix)
│       └── tts.ts             # bulbul:v4-flash
├── supabase/
│   └── schema.sql             # Database schema with RLS enabled
├── .env.example               # Required server-only environment variable names
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js (current LTS)
- A [Sarvam AI](https://www.sarvam.ai/) API key
- A [Supabase](https://supabase.com/) project (Postgres + public audio bucket)

### 1. Clone and install

```bash
git clone https://github.com/OmkarPujeri/kissa.git
cd kissa
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the server-only values (none should start with `NEXT_PUBLIC_`):

| Variable | Purpose |
|---|---|
| `SARVAM_API_KEY` | API key for Sarvam AI (LLM, TTS, STT) |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service role key |
| `IP_HASH_SALT` | Random salt used to hash visitor IPs for rate limiting |

### 3. Set up the database

Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create the `stories`, `segments`, `recall_questions`, and `usage` tables with RLS enabled.

### 4. Verify Sarvam connectivity

```bash
npm run smoke
```

This runs one call each to `sarvam-105b`, `bulbul:v4-flash`, and `saaras:v4` and writes a temporary clip to `.smoke/tts.mp3` (gitignored).

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run smoke` | Run the live Sarvam LLM → TTS → STT smoke test |

---

## Documentation

- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md): Product requirements, demo stories, and API notes
- [`docs/DESIGN.md`](docs/DESIGN.md): Design system, accessibility, architecture, and flows
- [`docs/FILE_STRUCTURE.md`](docs/FILE_STRUCTURE.md): Target directory layout and conventions

---

## Limitations (Honest Notes)

- Built for **Hindi, Hinglish, and English**; other languages are out of scope for v1.
- `saaras:v4` accepts up to **30 seconds** per audio request, so spoken recall answers are capped at 25 seconds each.
- A system prompt alone cannot guarantee zero leakage on famous stories, so the spoiler guard is enforced structurally (sending only segments up to the pause point) and verified with adversarial questions on original fiction.
- User accounts, voice cloning, EPUB import, and always-listening wake words are intentionally out of scope.
