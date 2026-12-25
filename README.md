# Kissa

**Turn any chapter or book page into a full-cast audiobook, and talk back to it without spoilers.**

Paste a chapter, snap a photo of a book page, or upload a PDF. Kissa casts each character in a distinct voice and plays the story aloud line by line. Interrupt any character with a spoken question in Hindi, Hinglish, or English; they reply in character without spoiling what comes next. At the end of a chapter, Kissa checks what you remember and saves a Memory Card you can revisit later.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%26_Storage-3FCF8E?logo=supabase&logoColor=white)

> **Live demo:** [https://kissa-sarvam.vercel.app](https://kissa-sarvam.vercel.app)
>
> **Status:** Phases 0 to 7 complete and live.
> - **Phase 0 to 5 (Core Reader & Demos):** Hand-reviewed demo stories (*The Lion and the Clever Rabbit* in Devanagari Hinglish and *The Case of the Cold Copper Dish* in English), 36 cached Bulbul v4 Flash clips, the interactive 3-column Studio preview, multi-voice reader with prefetch, tap-to-ask (`saaras:v4` + spoiler-safe `sarvam-105b-conversations` + cached filler clips), chapter recall with local Memory Cards, and the `"Before we go on"` return-visit prompt (`?revisit=1`).
> - **Phase 6 (Create & Memory Shelf):** Turn pasted text into a full-cast chapter via `/create` and `/api/ingest`, and browse saved local Memory Cards at `/cards`.
> - **Phase 7 (Scan Page or PDF):** Extract chapter text directly from book page photos or PDFs in the `Scan page or PDF` tab using Sarvam Document AI (`sarvam-vision-v1`) via `/api/scan`, complete with a one-click sample PDF at `public/samples/clockmaker-sample.pdf`.
> - **Credit protection:** Per-IP hashed daily limits in Supabase `usage` (`2` created chapters, `2` page scans, `10` questions, and `10` recall checks per visitor per day), plus `LIVE_FEATURES=off` to pause live endpoints while keeping cached demos playable.

---

## Why Kissa?

Most people start audiobooks and stop paying attention, then forget everything a week later. Kissa turns passive reading and listening into an active conversation:

- **Create from text, photos, or PDFs:** Paste any story on `/create`, or switch to `Scan page or PDF` to extract text from a page photo or PDF (or click `Try sample PDF` to test it in one click).
- **Interactive Studio preview:** Explore the 3-column story Studio on the landing page before opening a full story.
- **Multi-voice read-along:** Each character has a distinct voice and colour. The active line highlights in sync while the next two segments prefetch.
- **Tap to ask:** Hold or tap the mic (or type if mic access is off), ask a question in Hindi, Hinglish, or English, hear an instant cached filler clip while the answer generates, and hear the character reply.
- **Spoiler guard:** The server only sends story segments up to your current pause point, so characters cannot leak what happens next.
- **Chapter recall & Memory Cards:** After a chapter, answer two short spoken questions for gentle feedback on what you remembered and what you missed, saved locally in `localStorage` and browsable on `/cards`.
- **"Before we go on":** On a return visit (or via `?revisit=1`), a character checks back on one missed point before playback resumes.

---

## Sarvam AI Integration

All Sarvam API calls live under [`src/lib/sarvam/`](src/lib/sarvam/) and are strictly server-side:

| Product | Model | Role in Kissa | Module |
|---|---|---|---|
| **Text to Speech** | `bulbul:v4-flash` | Character narration and spoken replies (MP3, Devanagari-aware Hindi/English) | [`src/lib/sarvam/tts.ts`](src/lib/sarvam/tts.ts) |
| **Language Model** | `sarvam-105b-conversations` / `sarvam-105b` | Spoiler-safe character replies, chapter casting/scripting, and chapter recall grading | [`src/lib/sarvam/llm.ts`](src/lib/sarvam/llm.ts) |
| **Speech to Text** | `saaras:v4` (`codemix`) | Transcribes spoken questions and recall answers in Hindi, Hinglish, and English | [`src/lib/sarvam/stt.ts`](src/lib/sarvam/stt.ts) |
| **Document AI** | `sarvam-vision-v1` | Extracts story text from uploaded book page photos and PDFs (`/api/scan`) | [`src/lib/sarvam/vision.ts`](src/lib/sarvam/vision.ts) |

Shared fetch, retries/backoff on `429`/`503`, and credit-exhaustion (`402`) handling live in [`src/lib/sarvam/client.ts`](src/lib/sarvam/client.ts).

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js)<br/>Audio queue, MediaRecorder, localStorage"]
  API["Next.js API Routes<br/>/api/stories · /api/ingest · /api/scan · /api/tts · /api/ask · /api/recall"]
  Sarvam["Sarvam AI<br/>Bulbul v4 Flash · Sarvam 105B · Saaras v4 · Sarvam Vision v1"]
  DB["Supabase<br/>Postgres (RLS) + audio Storage bucket"]

  Browser <--> API
  API <--> Sarvam
  API <--> DB
```

- **No microphone audio or uploaded page is stored.** Mic recordings are streamed for transcription and discarded; page uploads are sent to Sarvam Document AI for extraction and discarded.
- **Row Level Security** is enabled on every Supabase table with no public policies; only the server-side service role key reads or writes.
- **Per-IP daily rate limits** are tracked in the Supabase `usage` table using salted SHA-256 IP hashes (`2` created chapters, `2` page scans, `10` questions, and `10` recall checks per visitor per day), with `LIVE_FEATURES=off` pausing live `/api/ask`, `/api/recall`, `/api/ingest`, `/api/scan`, and uncached `/api/tts` calls while keeping all cached demos playable.
- **Audio caching** keys synthesized clips by `sha256(model|speaker|language|pace|text)` in the Supabase `audio` bucket so repeated demo plays stay fast and cheap.

---

## Project Structure

```text
kissa/
├── data/demos/
│   ├── lion-and-rabbit.json   # Demo 1: Devanagari Hinglish fable
│   └── mystery.json           # Demo 2: Original Coonoor mystery in English
├── docs/
│   ├── REQUIREMENTS.md        # Product scope, features, Sarvam API reference
│   ├── DESIGN.md              # Visual tokens, UX states, architecture, core flows
│   └── FILE_STRUCTURE.md      # Target layout and engineering rules
├── public/
│   ├── fillers/
│   │   ├── en-IN.mp3          # Cached filler clip played while ask/recall processes
│   │   └── hi-IN.mp3          # Cached Hindi filler clip
│   └── samples/
│       └── clockmaker-sample.pdf # One-click sample PDF for Document AI scanning
├── scripts/
│   ├── seed-demos.ts          # Validates demo JSON, synthesizes & caches audio, seeds Supabase
│   ├── smoke-test.ts          # Live check: Sarvam 105B -> Bulbul v4 Flash -> Saaras v4
│   └── test-spoilers.ts       # Adversarial 20-probe spoiler guard verification
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ask/route.ts           # STT + spoiler-safe character reply + TTS
│   │   │   ├── ingest/route.ts        # Casts characters & builds playable chapter script
│   │   │   ├── recall/route.ts        # STT + recall grading + TTS feedback
│   │   │   ├── scan/route.ts          # Sarvam Document AI (sarvam-vision-v1) page/PDF scan
│   │   │   ├── stories/route.ts       # Demo story listing
│   │   │   ├── stories/[id]/route.ts  # Story metadata, segments, recall questions
│   │   │   └── tts/route.ts           # Cached segment audio lookup / fallback synthesis
│   │   ├── cards/page.tsx             # Local Memory Cards shelf
│   │   ├── create/page.tsx            # Chapter creation & Scan page or PDF flow
│   │   ├── story/[id]/page.tsx        # Reader route (supports ?revisit=1 prompt)
│   │   ├── globals.css                # Tailwind v4 + editorial design tokens
│   │   ├── layout.tsx                 # Root layout and fonts
│   │   └── page.tsx                   # Landing page with Studio preview and demo cards
│   ├── components/
│   │   ├── AskSheet.tsx               # Pause-and-ask voice/text overlay
│   │   ├── CardsShelfClient.tsx       # Client view for saved Memory Cards
│   │   ├── CreateChapterClient.tsx    # Paste text / Scan page or PDF form + sample PDF trigger
│   │   ├── KissaMark.tsx              # Brand mark component
│   │   ├── MemoryCard.tsx             # Local chapter recall Memory Card view
│   │   ├── MicButton.tsx              # Press-to-ask / tap-to-record mic control
│   │   ├── PlayerDock.tsx             # Playback bar, scrubber, and ask trigger
│   │   ├── RecallPanel.tsx            # Two-question chapter recall flow
│   │   ├── ScriptView.tsx             # Synchronized multi-voice script reader
│   │   ├── SiteHeader.tsx             # Shared site navigation header
│   │   ├── StoryReader.tsx            # Main reader orchestrator + ?revisit=1 prompt
│   │   └── StudioShowcase.tsx         # Interactive 3-column Studio preview on landing
│   ├── hooks/
│   │   ├── useAudioQueue.ts           # Segment playback queue with 2-clip prefetch
│   │   └── useRecorder.ts             # MediaRecorder wrapper with 25s cap & MIME fallback
│   └── lib/
│       ├── audioCache.ts              # SHA-256 content-addressed Supabase Storage cache
│       ├── db.ts                      # Server-only Supabase admin client
│       ├── memory.ts                  # localStorage Memory Cards, chapters, and revisit state
│       ├── prompts.ts                 # Spoiler-guarded ask, ingest, and recall prompt builders
│       ├── rateLimit.ts               # Hashed-IP daily rate limits & LIVE_FEATURES flag
│       ├── sarvam/
│       │   ├── client.ts              # Shared fetch, 429/503 retries, 402 credit guard
│       │   ├── llm.ts                 # sarvam-105b / sarvam-105b-conversations
│       │   ├── stt.ts                 # saaras:v4 (codemix) with MIME strip
│       │   ├── tts.ts                 # bulbul:v4-flash synthesis
│       │   └── vision.ts              # sarvam-vision-v1 async parse/poll/results
│       ├── schema.ts                  # Zod schemas for demo JSON validation
│       ├── stories.ts                 # Server-side story and segment queries
│       ├── types.ts                   # Shared TypeScript interfaces
│       └── voices.ts                  # Speaker voice and pace resolution
├── supabase/
│   └── schema.sql                     # Postgres schema (stories, segments, recall_questions, usage) with RLS
├── .env.example                       # Server-only environment variable template
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js (current LTS)
- A [Sarvam AI](https://www.sarvam.ai/) API key
- A [Supabase](https://supabase.com/) project (Postgres + public `audio` Storage bucket)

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
| `IP_HASH_SALT` | Random salt used to hash visitor IPs for daily rate limiting |
| `LIVE_FEATURES` | Optional switch (`on` by default); set to `off` to pause live `/api/ask`, `/api/recall`, `/api/ingest`, `/api/scan`, and uncached `/api/tts` calls while keeping cached demos working |

### 3. Set up the database and seed demos

Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create the `stories`, `segments`, `recall_questions`, and `usage` tables with RLS enabled, then validate or seed the demo stories:

```bash
npx tsx scripts/seed-demos.ts --dry-run
npx tsx scripts/seed-demos.ts
```

### 4. Verify Sarvam connectivity

```bash
npm run smoke
```

This runs one call each to `sarvam-105b`, `bulbul:v4-flash`, and `saaras:v4` and writes a temporary clip to `.smoke/tts.mp3` (gitignored).

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To test the `"Before we go on"` return-visit prompt directly after completing a chapter's recall card, append `?revisit=1` to the story URL.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run smoke` | Run the live Sarvam LLM -> TTS -> STT smoke test |
| `npx tsx scripts/seed-demos.ts --dry-run` | Validate both demo JSON files and voice configs without writing to Supabase or calling Sarvam |
| `npx tsx scripts/test-spoilers.ts --yes` | Run the 20-probe adversarial spoiler-guard suite against `sarvam-105b-conversations` |

---

## Documentation

- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md): Product requirements, demo stories, and API notes
- [`docs/DESIGN.md`](docs/DESIGN.md): Design system, accessibility, architecture, and flows
- [`docs/FILE_STRUCTURE.md`](docs/FILE_STRUCTURE.md): Target directory layout and conventions

---

## Limitations (Honest Notes)

- Built for **Hindi, Hinglish, and English**; other languages are out of scope for v1.
- `saaras:v4` accepts up to **30 seconds** per REST audio request, so spoken questions and recall answers are capped at **25 seconds** each.
- Chrome and Safari `MediaRecorder` outputs MIME strings with codec parameters (such as `audio/webm;codecs=opus` or `audio/mp4;codecs=mp4a.40.2`), which Sarvam STT rejects with HTTP 400; [`src/lib/sarvam/stt.ts`](src/lib/sarvam/stt.ts) strips everything from `;` onward before uploading.
- Chapter recall grading uses `sarvam-105b-conversations` rather than `sarvam-105b` because `sarvam-105b` still burned reasoning tokens on Devanagari Hindi inputs even when `reasoning_effort: null` was passed.
- A system prompt alone cannot stop an LLM from knowing the ending of famous public-domain tales like the Panchatantra. The spoiler guard is enforced structurally (sending only segments up to the pause point) and verified on the original Coonoor mystery (`18/20` clean on the adversarial suite with `0` direct plot leaks, and meta-confirmation rules tightened afterward so characters refuse to confirm or deny guesses about unseen events).
- User accounts, voice cloning, EPUB import, and always-listening wake words are intentionally out of scope.
