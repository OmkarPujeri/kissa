# Kissa — Shipped Milestones

Every milestone below is live in production at [kissa-sarvam.vercel.app](https://kissa-sarvam.vercel.app).

## Core Platform & Multilingual Library (Phases 0–7)
- **Full-Cast Audiobook Engine**: Multi-character script diarization via `sarvam-105b-conversations` and expressive character voices via `bulbul:v4-flash`, with lookahead 2-segment audio prefetching and synchronized line highlighting.
- **14-Book Multilingual Catalog**: Curated English, Hindi, Marathi, and Hinglish library with custom cover artwork, searchable flat-grid shelving, and pre-cached audio in Supabase Storage.
- **Create Studio (`/create`)**: End-to-end ingestion from PDF uploads, printed book-page photos (`sarvam-vision-v1` Document AI), and pasted text into full-cast audiobooks.
- **Spoiler-Free Voice Q&A & Recall**: Pause at any paragraph to ask characters questions by voice (`saaras:v4` codemix STT) or text with server-enforced context boundaries (`0` leaks across 20 adversarial probes), plus end-of-chapter spoken Recall and saved Memory Cards (`/cards`).

## Mid-Chapter Language Switching & Director Controls (Phases 8–9)
- **Live 4-Language Switching**: Apple-style Translate menu in the reader header switches any chapter mid-playback across English, Hindi, Marathi (`mayura:v1`), and conversational Hinglish (`sarvam-105b-conversations`) while preserving character voices and spoiler guards.
- **Voice & Pace Director**: Per-character Bulbul v4 Flash voice persona swapping and `0.85x`–`1.25x` pace tuning with single-line audition previews (`/api/voice-preview`).

## Production Hardening, Caching & Retention
- **DB-Cached Translations & Pre-Warming**: Added RLS-protected `segment_translations` table in Supabase and pre-warmed flagship titles (*Alice's Adventures in Wonderland*, *Idgah*, *Shyamchi Aai*) across all 4 languages for instant, zero-credit repeat switching.
- **Atomic Usage Circuit Breaker**: Upgraded per-IP quotas and global daily circuit breakers to an atomic `increment_usage` Postgres RPC (`pg_advisory_xact_lock`, `service_role`-only) alongside cache-first `/api/tts` and `/api/translate-story`.
- **Reader Persistence & Continue Listening**: Saves last played line, active language, and Director voice/pace overrides per book in `localStorage`, surfaced via a dismissible Continue Listening bar on `/` and `/listen`.
- **Memory Retention Upgrades**: Added client-side PNG Memory Card downloads, 1-click note copying, per-card recall percentages, and a **Test Your Memory** Flashback Quiz mode on `/cards`, plus a live **Spoiler Lock** telemetry bar inside `AskSheet`.
- **SEO, Reliability & Cross-Browser QA**: Added `maxDuration = 60` across all AI API routes, branded `error.tsx` & `not-found.tsx`, `src/proxy.ts` HTTP 404 enforcement for invalid story UUIDs, `robots.ts`, `sitemap.ts`, generated `opengraph-image.tsx`, `GET /api/health`, `POST /api/waitlist`, iOS Safari `MediaRecorder` buffer hardening, mobile touch targets, and desktop keyboard shortcuts (`Space`, `←/→`, `A`/`M`).
