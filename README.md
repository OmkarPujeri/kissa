<div align="center">
  <img src="./public/kissa-mark.png" alt="Kissa logo" width="84" height="84" />
  <h1>Kissa</h1>
  <p><strong>Finish more books, and actually remember them. Full-cast audiobooks in 4 languages with spoken recall, Memory Cards, and spoiler-free character Q&amp;A.</strong></p>

  <p>
    <a href="https://kissa-sarvam.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-kissa--sarvam.vercel.app-F4C95D?style=for-the-badge&logo=vercel&logoColor=08111E" alt="Live Demo" /></a>
    <a href="https://kissa-sarvam.vercel.app/kissa-launch.mp4"><img src="https://img.shields.io/badge/Launch_Video-45s_with_Audio-F59E0B?style=for-the-badge&logo=vercel&logoColor=08111E" alt="Launch Video" /></a>
    <img src="https://img.shields.io/badge/Next.js-16-08111E?style=for-the-badge&logo=next.js&logoColor=F4EFE6" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-08111E?style=for-the-badge&logo=react&logoColor=60A5FA" alt="React 19" />
    <img src="https://img.shields.io/badge/Sarvam_AI-Full_Stack-08111E?style=for-the-badge" alt="Sarvam AI" />
    <img src="https://img.shields.io/badge/Supabase-Postgres_%26_Storage-08111E?style=for-the-badge&logo=supabase&logoColor=34D399" alt="Supabase" />
  </p>
</div>

<p align="center">
  <img src="./public/kissa-demo.gif" alt="Kissa animated product preview built with HyperFrames" width="100%" />
  <br />
  <sub><a href="https://kissa-sarvam.vercel.app/kissa-launch.mp4">Watch full 45s HD launch video with real 4-language Sarvam audio →</a></sub>
</p>

---

## Why Kissa

Most audiobooks are read by a single monotone voice, locked to one language, and completely passive. Kissa turns any chapter or book page into a **multi-voice interactive performance** built natively for Indian and English readers:

| Core Pillar | Route | What You Can Do |
|---|---|---|
| **Create Multi-Part Audiobooks** | [`/create`](https://kissa-sarvam.vercel.app/create) | Upload a multi-page PDF, snap a page, or paste up to 48,000 characters. Kissa splits long books into parts, locks one consistent cast across them, and generates each part lazily when you reach it in **English, Hindi, Hinglish, or Marathi**. |
| **Listen to Full Casts** | [`/listen`](https://kissa-sarvam.vercel.app/listen) | Browse 13 authentic public-domain excerpts, labelled adaptations, and a Kissa Original with consistent typographic covers, Continue Listening resume, synchronized highlighting, 2-segment prefetching, and keyboard shortcuts (`Space`, `←/→`, `A`). |
| **Switch Languages Mid-Chapter** | `/story/[id]` | Tap the Translate menu in the reader header to switch any chapter live between **English, Hindi, Marathi, and Hinglish** backed by DB-cached translations while preserving character voices and spoiler guards. |
| **Voice & Pace Director** | `/story/[id]` | Swap any character's Bulbul v4 Flash voice persona and tune speaking pace (`0.85x` to `1.25x`) with single-line audition previews and persistent per-book preferences. |
| **Spoken Recall, Streak & Spoiler Lock** | [`/interact`](https://kissa-sarvam.vercel.app/interact) · [`/cards`](https://kissa-sarvam.vercel.app/cards) | Upcoming lines stay blurred under **Spoiler Lock** while you ask characters questions by voice. Finish each part with a spoken recall to earn a **Memory Card**, test yourself in **Flashback Quiz**, and grow your **2027 reading streak**. |

---

## 4-Language Native Experience

Kissa is engineered for how India actually reads and listens:

- **English (`en-IN`)**: Indian English full-cast narration and dialogue.
- **Hindi (`hi-IN`)**: Devanagari script with expressive Bulbul v4 Flash character personas and native Mayura translation.
- **Marathi (`mr-IN`)**: Dedicated Marathi narration and character voices (e.g., *Shyamchi Aai*) with native Mayura translation.
- **Hinglish (`hinglish`)**: Conversational Hindi + English code-mixing adapted through Sarvam 105B (Devanagari + Latin script) so dialogue sounds natural rather than literal.

---

## Sarvam AI Full-Stack Architecture

Every Sarvam API call runs strictly on the server under [`src/lib/sarvam/`](src/lib/sarvam/) with exponential backoff on `429`/`503` and graceful `402` credit-exhaustion handling:

| Capability | Sarvam Model | Purpose in Kissa | Module |
|---|---|---|---|
| **Multi-Voice TTS** | `bulbul:v4-flash` | Character narration, Director single-line previews, and spoken Q&A replies | [`src/lib/sarvam/tts.ts`](src/lib/sarvam/tts.ts) |
| **Reasoning & Casting LLM** | `sarvam-105b-conversations` | Character casting, dialogue scripting, natural Hinglish adaptation, spoiler-safe Q&A, and recall grading | [`src/lib/sarvam/llm.ts`](src/lib/sarvam/llm.ts) |
| **Multilingual STT** | `saaras:v4` (`codemix`) | Transcribes voice questions and recall answers in English, Hindi, Hinglish, and Marathi | [`src/lib/sarvam/stt.ts`](src/lib/sarvam/stt.ts) |
| **Translation** | `mayura:v1` + `sarvam-105b-conversations` | Mid-chapter language switching (Mayura for English, Hindi, Marathi; Sarvam 105B for Hinglish) with Postgres caching | [`src/lib/sarvam/translate.ts`](src/lib/sarvam/translate.ts) |
| **Document AI** | `sarvam-vision-v1` | Extracts clean chapter text from uploaded PDFs and book page photos (`/api/scan`) | [`src/lib/sarvam/vision.ts`](src/lib/sarvam/vision.ts) |

```mermaid
flowchart LR
  Browser["Next.js Client<br/>Audio Queue · MediaRecorder · Director Controls · localStorage"]
  API["Next.js API Routes<br/>/api/scan · /api/ingest · /api/translate-story · /api/voice-preview · /api/tts · /api/ask · /api/recall"]
  Sarvam["Sarvam AI<br/>Bulbul v4 Flash · Sarvam 105B · Saaras v4 · Mayura v1 · Vision v1"]
  Supabase["Supabase<br/>Postgres (RLS) · Content-Addressed Audio Bucket"]

  Browser <--> API
  API <--> Sarvam
  API <--> Supabase
```

---

## Security, Privacy & Credit Protection

- **Zero audio or upload retention**: Voice recordings are streamed to `saaras:v4` and immediately discarded; uploaded PDFs and page photos are sent to `sarvam-vision-v1` and never persisted.
- **Content-addressed audio & translation caching**: Synthesized MP3s are cached in Supabase Storage under `sha256(model|speaker|language|pace|text)` ([`src/lib/audioCache.ts`](src/lib/audioCache.ts)), and translated chapters are cached in `segment_translations`. Cache hits are always checked before rate limits so repeat plays and language switches cost zero credits.
- **Strict Row Level Security (RLS)**: All 6 Supabase tables (`stories`, `segments`, `recall_questions`, `usage`, `segment_translations`, `waitlist`) enforce RLS with zero public policies; only server-side service-role handlers access the database.
- **Atomic rate limiting & global circuit breaker**: Salted SHA-256 IP hashes enforce per-visitor quotas alongside a global daily circuit breaker via an atomic Postgres RPC (`increment_usage`), sized so visitors can listen all the way through multiple 60-line chapters without stopping partway. Once triggered, live AI pauses gracefully while all pre-cached library books and cached translations stay 100% playable. A `LIVE_FEATURES=off` kill-switch and `GET /api/health` readiness endpoint are also built in.

---

## Project Structure

```text
kissa/
├── data/demos/                  # Curated public-domain & Indian classic demo scripts
├── public/
│   ├── covers/                  # Consistent clothbound typographic SVG covers for all 13 library titles
│   ├── fillers/                 # Instant cached filler audio clips (en-IN, hi-IN)
│   ├── samples/                 # One-click sample PDF (alice-chapter-1.pdf)
│   ├── kissa-mark.png           # Official Kissa brand icon
│   ├── favicon.ico              # Browser tab favicon
│   ├── kissa-demo.gif           # Animated README product walkthrough
│   └── kissa-launch.mp4         # 45s HD launch video with 4-language Sarvam audio
├── scripts/
│   ├── seed-demos.ts            # Validates, synthesizes, caches, and seeds demo books
│   ├── prewarm-translations.ts  # Pre-warms DB translations (and optional audio) across 4 languages
│   ├── smoke-test.ts            # End-to-end Sarvam 105B -> Bulbul v4 -> Saaras v4 check
│   └── test-spoilers.ts         # Adversarial 20-probe spoiler boundary verification
├── src/
│   ├── proxy.ts                 # Enforces HTTP 404 on malformed /story/[id] URLs before streaming
│   ├── app/
│   │   ├── page.tsx             # Home: PDF-to-audiobook pitch, animated HeroStage, Continue Listening
│   │   ├── listen/page.tsx      # Searchable flat-grid library with category filters
│   │   ├── create/page.tsx      # 3-step Create Studio (PDF/Photo/Paste -> 4 Languages -> Cast)
│   │   ├── interact/page.tsx    # Spoiler-free voice interaction showcase
│   │   ├── cards/page.tsx       # Saved Memory Cards shelf with Flashback Quiz & PNG export
│   │   ├── story/[id]/page.tsx  # Dark-stage reader, Translate menu, Ask / Director / Recall tabs
│   │   ├── error.tsx            # Branded error boundary with recovery
│   │   ├── not-found.tsx        # Branded 404 page
│   │   ├── opengraph-image.tsx  # Generated 1200x630 social preview card
│   │   ├── robots.ts            # Search crawler rules
│   │   ├── sitemap.ts           # Sitemap covering core pages & all 13 catalog titles
│   │   └── api/                 # Server-only route handlers (scan, ingest, translate-story, voice-preview, tts, ask, recall, stories, waitlist, health)
│   ├── components/              # Modular UI components (HeroStage, StoryReader, LanguageMenu, DirectorPanel, MemoryCard, ContinueListeningBar, ...)
│   ├── hooks/                   # useAudioQueue (language/voice-aware prefetching) & useRecorder
│   └── lib/                     # Sarvam SDK wrappers, voices catalog, prompts, audioCache, rateLimit, memoryCardExport
└── supabase/schema.sql          # Postgres schema, RLS policies, and atomic increment_usage RPC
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
| `npm run prewarm:translations` | Pre-warm DB-cached 4-language translations for flagship books |
| `npx tsx scripts/test-spoilers.ts --yes` | Run adversarial 20-probe spoiler-guard verification suite |

---

## Shipped Milestones

See [MILESTONES.md](./MILESTONES.md) for the complete log of shipped releases across the 5-product Sarvam AI stack, caching, retention, and production hardening.
