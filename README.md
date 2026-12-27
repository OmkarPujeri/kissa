<div align="center">
  <img src="./public/kissa-mark.png" alt="" width="68" height="68" />
  <h1>Kissa</h1>
  <p><strong>Audiobooks you can talk to.</strong></p>
  <p>Pause a chapter, ask a character a question and hear their reply.<br />Listen in English, Hindi, Marathi or Hinglish.</p>
  <p>
    <strong><a href="https://kissa-sarvam.vercel.app">Try Kissa</a></strong> ·
    <a href="https://kissa-sarvam.vercel.app/listen">Library</a> ·
    <a href="https://kissa-sarvam.vercel.app/create">Create</a> ·
    <a href="#run-locally">Local setup</a>
  </p>
  <a href="https://kissa-sarvam.vercel.app/kissa-launch.mp4">
    <img src="./public/kissa-launch.jpg" alt="Watch the Kissa launch film. A page turns in Alice’s Adventures in Wonderland." width="100%" />
  </a>
  <p><a href="https://kissa-sarvam.vercel.app/kissa-launch.mp4"><strong>Watch video</strong></a> · <a href="./public/kissa-launch.mp4?raw=true">Download MP4</a> · 40 seconds · 1080p</p>
</div>

## Try the scene from the film

> “Why did you follow the rabbit?”

1. On the [home page](https://kissa-sarvam.vercel.app), press **Play sample**. Switch languages to hear the same line four ways.
2. Choose **Open chapter** or [jump to the moment Alice follows the rabbit](https://kissa-sarvam.vercel.app/story/0b7eddca-43d8-4752-9486-c6be35519b2d?line=6&lang=en-IN).
3. Select **Ask a character** (**Ask** on a phone), choose **Alice** and type or speak the question. Her answer plays in her voice.
4. Select **Back to book** and resume. When the chapter ends, choose **Start recall** to save a [Memory Card](https://kissa-sarvam.vercel.app/cards).

The film uses Kissa’s four sample recordings and an excerpt from Alice’s reply, all voiced by Sarvam AI. Each reply is generated when you ask. To avoid spoilers, the [Ask route](./src/app/api/ask/route.ts) reads the chapter only up to your current line.

## Reading and listening

| What you can do | How it works |
| --- | --- |
| Bring your own chapter | [Create](https://kissa-sarvam.vercel.app/create) accepts a PDF or page photo up to 10 MB, or up to 48,000 characters of text. Kissa splits longer works into parts and keeps the cast consistent as you open each part. |
| Listen to a full cast | Pick from [13 library titles](https://kissa-sarvam.vercel.app/listen). Follow the highlighted text, tap a line to play it or change language mid-chapter. A shared link preserves the line and language. |
| Make the reader yours | Choose Paper, Dark or E-ink. Add rain, a fireplace, night sounds or library ambience. Preview a character’s voice and set their pace from 0.85× to 1.25×. |
| Return to a passage | Use the ribbon to bookmark your place or select words to highlight them. **Saved** shows your bookmark and highlights for the current language. **Catch me up** recaps the story so far. |
| Review what you remember | Speak or type your answers. A Memory Card records what you remembered and missed. Successful reviews progress through one, three and seven days before mastery. |

On a keyboard, press **Space** to play or pause, **←** or **→** to move one line, and **A** to ask a question.

## How Kissa works

The Next.js 16 app uses React 19 for the reader and player. Server routes handle Sarvam requests, store the script in Supabase and return audio URLs to the browser.

```mermaid
flowchart LR
  Reader["Reader and player"] <--> API["Next.js API routes"]
  API <--> Sarvam["Sarvam AI"]
  API <--> DB["Supabase Postgres"]
  API --> Audio["Supabase Storage"]
  Audio --> Reader
```

| Sarvam model | Job | Implementation |
| --- | --- | --- |
| `sarvam-vision-v1` | Extract text from PDFs and page photos | [Document scanning](./src/lib/sarvam/vision.ts) |
| `sarvam-105b-conversations` | Cast characters, write dialogue, answer questions and grade recall | [Chat](./src/lib/sarvam/llm.ts) · [Prompts](./src/lib/prompts.ts) |
| `bulbul:v4-flash` | Voice the narrator, cast, previews and spoken replies | [Speech synthesis](./src/lib/sarvam/tts.ts) |
| `saaras:v4` in `codemix` mode | Transcribe spoken questions and recall answers | [Speech recognition](./src/lib/sarvam/stt.ts) |
| `mayura:v1` and `sarvam-105b-conversations` | Translate passages and adapt Hindi-English dialogue for Hinglish | [Translation](./src/lib/sarvam/translate.ts) |

The [language settings](./src/lib/languages.ts) use `en-IN`, `hi-IN`, `mr-IN` and `hinglish`. Hinglish combines Devanagari and Latin text and uses `hi-IN` for speech synthesis.

### Storage, privacy and usage

- **Chapter links are shareable.** Anyone with the link can read the generated chapter. Audio files are served from a public bucket. Avoid uploading sensitive material.
- **On this device**, the browser keeps listening progress, saved links, highlights, bookmarks, ungenerated parts and Memory Cards. Clearing site data removes them.
- **On the server**, Kissa sends documents and voice input to Sarvam for processing. It stores generated chapters and translations in Postgres and synthesized audio in Storage. The app does not save the original uploads or microphone recordings.
- **Access and costs.** The [schema](./supabase/schema.sql) enables row-level security on all six tables. Server routes use the service role. [Usage limits](./src/lib/rateLimit.ts) apply per visitor and across the app. The [audio cache](./src/lib/audioCache.ts) reuses clips with the same model, speaker, language, pace and text.

## Run locally

Use Node.js 24 LTS with npm, a [Sarvam AI key](https://www.sarvam.ai/) and a [Supabase project](https://supabase.com/). If you use Node.js 22, install version 22.18 or newer.

### 1. Install dependencies

```bash
git clone https://github.com/OmkarPujeri/kissa.git
cd kissa
npm ci
cp .env.example .env.local
```

### 2. Configure the server

Set the values from [`.env.example`](./.env.example) in `.env.local`. Keep this file and the service role key private.

| Variable | Value |
| --- | --- |
| `SARVAM_API_KEY` | Sarvam API key |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key |
| `IP_HASH_SALT` | A private random string used to hash visitor addresses for usage limits |
| `LIVE_FEATURES` | `on` for live generation or `off` to pause it. The bundled home page sample still plays. |

### 3. Set up the library

Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. Create a public Storage bucket named `audio`.

Seed the library from [`data/demos/`](./data/demos/). This command refreshes the demo records and removes retired demos. By default, Kissa generates missing speech during playback.

```bash
npx tsx scripts/seed-demos.ts
```

To cache the library audio in advance, run `npx tsx scripts/seed-demos.ts --dry-run` to count missing clips. Then use `npx tsx scripts/seed-demos.ts --with-audio`. This uses Sarvam credits. If more than 20 clips are missing, the script requires `--yes` to proceed.

### 4. Start Kissa

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000). The [health endpoint](http://localhost:3000/api/health) reports the server configuration, database connectivity and number of seeded stories. It does not test a live Sarvam request.

## Checks and maintenance

```bash
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:ui
```

The [browser tests](./tests/reader.spec.ts) use the seeded Alice chapter and simulate generation, character replies and grading. They run on desktop and phone layouts. Use `PLAYWRIGHT_CHANNEL=chrome npm run test:ui` with installed Chrome, or set `KISSA_TEST_URL` to test an existing server.

These optional commands make live requests and can use Sarvam credits.

| Command | Purpose |
| --- | --- |
| `npm run smoke` | Check chat, speech synthesis and transcription end to end |
| `npm run prewarm:translations` | Cache translations for selected demo stories |
| `npx tsx scripts/test-spoilers.ts --yes` | Run spoiler checks against two demo stories |

## Project files

| Path | Contents |
| --- | --- |
| [`src/app/`](./src/app/) | Home, library, creation, reader, [interaction guide](https://kissa-sarvam.vercel.app/interact), cards and [API routes](./src/app/api/) |
| [`src/components/`](./src/components/) · [`src/hooks/`](./src/hooks/) | Reader, page turns, audio queue and recording controls |
| [`src/lib/`](./src/lib/) | Sarvam clients, catalog, caching, browser storage and usage limits |
| [`public/samples/`](./public/samples/) | The [sample chapter PDF](./public/samples/alice-chapter-1.pdf) and voice clips |
| [`public/kissa-launch.mp4`](./public/kissa-launch.mp4) · [`poster`](./public/kissa-launch.jpg) | Launch video and README cover |
| [`scripts/`](./scripts/) | Seeding, translation caching and live checks |

The White Rabbit illustration is [John Tenniel’s public-domain engraving](https://commons.wikimedia.org/wiki/File:Down_the_Rabbit_Hole.png). See [Milestones](./MILESTONES.md) for the release history.
