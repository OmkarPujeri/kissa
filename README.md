<div align="center">
  <img src="./public/kissa-mark.png" alt="Kissa logo" width="76" height="76" />
  <h1>Kissa</h1>
  <p><strong>Turn any book, PDF, or chapter into a full-cast audiobook in 4 languages, and talk back to the story without spoilers.</strong></p>

  <p>
    <a href="https://kissa-sarvam.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-kissa--sarvam.vercel.app-F4C95D?style=for-the-badge&logo=vercel&logoColor=08111E" alt="Live Demo" /></a>
    <img src="https://img.shields.io/badge/Next.js-16-08111E?style=for-the-badge&logo=next.js&logoColor=F4EFE6" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-08111E?style=for-the-badge&logo=react&logoColor=60A5FA" alt="React 19" />
    <img src="https://img.shields.io/badge/Sarvam_AI-Full_Stack-08111E?style=for-the-badge" alt="Sarvam AI" />
    <img src="https://img.shields.io/badge/Supabase-Postgres_%26_Storage-08111E?style=for-the-badge&logo=supabase&logoColor=34D399" alt="Supabase" />
  </p>
</div>

<p align="center">
  <img src="./public/kissa-demo.svg" alt="Kissa animated product walkthrough showing PDF ingestion, 4-language full-cast playback, and spoiler-free character Q&A" width="100%" />
</p>

---

## What Kissa Does

Most audiobooks are read by a single monotone voice, locked to one language, and completely passive. Kissa turns any chapter or book page into a **multi-voice interactive performance** built natively for Indian and English readers:

| Core Pillar | Route | What You Can Do |
|---|---|---|
| **Create Audiobooks** | [`/create`](https://kissa-sarvam.vercel.app/create) | Upload a PDF, snap a photo of a printed page, or paste text. Kissa extracts the text, identifies every speaking character, and casts distinct Sarvam voices in **English, Hindi, Hinglish, or Marathi**. |
| **Listen to Full Casts** | [`/listen`](https://kissa-sarvam.vercel.app/listen) | Browse 14 classic books, Indian stories, and essays with real book covers, synchronized line-by-line highlighting, 2-segment audio prefetching, and speed controls. |
| **Interact Without Spoilers** | [`/interact`](https://kissa-sarvam.vercel.app/interact) · `/story/[id]` | Pause at any paragraph to ask a character a question by voice or text in any of the 4 languages. The server enforces a strict context boundary so characters only know what happened up to your current line. |
| **Memory Cards** | [`/cards`](https://kissa-sarvam.vercel.app/cards) | Finish a chapter with two quick voice or text recall prompts. Kissa highlights what you remembered and what is worth revisiting, saving a local Memory Card with zero grades or pressure. |

---

## 4-Language Native Experience

Kissa is built for how India actually reads and listens:

- **English (`en-IN`)**: Indian English full-cast narration and dialogue.
- **Hindi (`hi-IN`)**: Devanagari script with expressive Bulbul v4 Flash character personas.
- **Marathi (`mr-IN`)**: Dedicated Marathi narration and character voices (e.g., *Shyamchi Aai*, *Batatyachi Chawl*).
- **Hinglish (`hinglish`)**: Natural conversational Hindi + English code-mixing rendered in Devanagari + Latin script.

---

## Sarvam AI Architecture

Every Sarvam API call runs strictly on the server under [`src/lib/sarvam/`](src/lib/sarvam/) with exponential backoff on `429`/`503` and graceful `402` credit-exhaustion handling:

| Capability | Sarvam Model | Purpose in Kissa | Module |
|---|---|---|---|
| **Multi-Voice TTS** | `bulbul:v4-flash` | Character narration, live audition previews, and spoken Q&A replies | [`src/lib/sarvam/tts.ts`](src/lib/sarvam/tts.ts) |
| **Reasoning & Casting LLM** | `sarvam-105b` / `sarvam-105b-conversations` | Character casting, dialogue scripting, Hinglish adaptation, spoiler-safe Q&A, and recall grading | [`src/lib/sarvam/llm.ts`](src/lib/sarvam/llm.ts) |
| **Multilingual STT** | `saaras:v4` (`codemix`) | Transcribes voice questions and recall answers in English, Hindi, Hinglish, and Marathi | [`src/lib/sarvam/stt.ts`](src/lib/sarvam/stt.ts) |
| **Translation** | `mayura:v1` + `sarvam-105b` | Mid-chapter language switching (Mayura for English, Hindi, Marathi; Sarvam 105B for natural Hinglish) | [`src/lib/sarvam/translate.ts`](src/lib/sarvam/translate.ts) |
| **Document AI** | `sarvam-vision-v1` | Extracts clean chapter text from uploaded PDFs and book page photos (`/api/scan`) | [`src/lib/sarvam/vision.ts`](src/lib/sarvam/vision.ts) |

```mermaid
flowchart LR
  Browser["Next.js Client<br/>Audio Queue · MediaRecorder · localStorage"]
  API["Next.js API Routes<br/>/api/scan · /api/ingest · /api/tts · /api/ask · /api/recall"]
  Sarvam["Sarvam AI<br/>Bulbul v4 Flash · Sarvam 105B · Saaras v4 · Vision v1"]
  Supabase["Supabase<br/>Postgres (RLS) · Content-Addressed Audio Bucket"]

  Browser <--> API
  API <--> Sarvam
  API <--> Supabase
```

---

## Security, Privacy & Credit Protection

- **Zero audio or upload retention**: Voice recordings are streamed to `saaras:v4` and immediately discarded; uploaded PDFs and page photos are sent to `sarvam-vision-v1` and never persisted.
- **Content-addressed audio caching**: Synthesized MP3s are cached in Supabase Storage under `sha256(model|speaker|language|pace|text)` ([`src/lib/audioCache.ts`](src/lib/audioCache.ts)) so repeat plays never burn TTS credits.
- **Strict Row Level Security (RLS)**: All Supabase tables (`stories`, `segments`, `recall_questions`, `usage`) enforce RLS with no public policies; only server-side service-role handlers access the database.
- **Per-IP daily rate limits**: Salted SHA-256 IP hashes track daily quotas (`2` created chapters, `2` page scans, `10` voice questions, `10` recall checks per visitor per day), plus a `LIVE_FEATURES=off` kill-switch that keeps cached library books playable.

---

## Project Structure

```text
kissa/
├── data/demos/                  # 14 curated public-domain & Indian classic demo scripts
├── public/
│   ├── covers/                  # Real book cover artwork for all 14 library titles
│   ├── fillers/                 # Instant cached filler audio clips (en-IN, hi-IN)
│   ├── samples/                 # One-click sample PDF (alice-chapter-1.pdf)
│   ├── kissa-mark.svg / .png    # Brand mark assets
│   └── kissa-demo.svg           # Animated README product walkthrough
├── scripts/
│   ├── seed-demos.ts            # Validates, synthesizes, caches, and seeds demo books
│   ├── smoke-test.ts            # End-to-end Sarvam 105B -> Bulbul v4 -> Saaras v4 check
│   └── test-spoilers.ts         # Adversarial 20-probe spoiler boundary verification
├── src/
│   ├── app/
│   │   ├── page.tsx             # Home: PDF-to-audiobook pitch, animated HeroStage, listen strip
│   │   ├── listen/page.tsx      # Full searchable library across 6 categories
│   │   ├── create/page.tsx      # 3-step Create Studio (PDF/Photo/Paste -> 4 Languages -> Cast)
│   │   ├── interact/page.tsx    # Spoiler-free voice interaction & recall showcase
│   │   ├── cards/page.tsx       # Saved local Memory Cards shelf
│   │   ├── story/[id]/page.tsx  # Dark-stage reader, cast header, Ask & Recall companion
│   │   └── api/                 # Server-only route handlers (scan, ingest, tts, ask, recall, stories)
│   ├── components/              # Modular UI components (HeroStage, StoryReader, ScriptView, PlayerDock, ...)
│   ├── hooks/                   # useAudioQueue (prefetching) & useRecorder (MediaRecorder)
│   └── lib/                     # Sarvam SDK wrappers, voices, catalog, prompts, audioCache, rateLimit
└── supabase/schema.sql          # Postgres schema with RLS enabled
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- A [Sarvam AI](https://www.sarvam.ai/) API key
- A [Supabase](https://supabase.com/) project with a public `audio` Storage bucket

### 1. Install dependencies

```bash
git clone https://github.com/OmkarPujeri/kissa.git
cd kissa
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your server-only keys:

```bash
cp .env.example .env.local
```

```env
SARVAM_API_KEY=...
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
IP_HASH_SALT=replace-with-random-string
LIVE_FEATURES=on
```

### 3. Initialize Supabase & seed demo books

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
2. Create a public Storage bucket named `audio`.
3. Seed the library and pre-cache audio:

```bash
npx tsx scripts/seed-demos.ts
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js 16 (Turbopack) dev server |
| `npm run build` | Production build verification |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm run smoke` | Live smoke test against Sarvam 105B, Bulbul v4 Flash, and Saaras v4 |
| `npx tsx scripts/test-spoilers.ts` | Run adversarial spoiler-guard verification suite |

---

## Roadmap

- [x] **Phases 0–7**: Multi-voice casting, 14-book multilingual library, spoiler-free voice Q&A, Chapter Memory Cards, and Sarvam Document AI PDF/photo scanning.
- [x] **Phase 8 (Live)**: Listen in Another Language: mid-chapter switching across English, Hindi, Marathi, and Hinglish (Mayura for EN/HI/MR, Sarvam 105B for natural Hinglish) with language-aware audio caching and intact spoiler guards.
- [x] **Phase 9 (Live)**: Voice & Pace Director Controls: per-character Bulbul v4 Flash voice swapping and `0.85x` to `1.25x` pace tuning with single-line audition previews.
