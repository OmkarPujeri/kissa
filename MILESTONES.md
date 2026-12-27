# Kissa — Shipped Milestones

Every milestone below is built for [kissa-sarvam.vercel.app](https://kissa-sarvam.vercel.app).

## Core Platform & Multilingual Library (Phases 0–7)
- **Full-Cast Audiobook Engine**: Multi-character script diarization via `sarvam-105b-conversations` and expressive character voices via `bulbul:v4-flash`, with lookahead 2-segment audio prefetching and synchronized line highlighting.
- **13-Book Multilingual Catalog**: Curated public-domain excerpts, Indian literature adaptations, and a Kissa Original across English, Hindi, Marathi, and Hinglish with authentic `2:3` print-bookshop cover artwork, searchable shelving, and pre-cached audio in Supabase Storage.
- **Create Studio (`/create`)**: End-to-end ingestion from multi-page PDF uploads, printed book-page photos (`sarvam-vision-v1` Document AI), and pasted text (up to 48,000 characters) split lazily into parts with a locked cast.
- **Spoiler-Free Voice Q&A & Recall**: Pause at any paragraph to ask characters questions by voice (`saaras:v4` codemix STT) or text with server-enforced context boundaries (`0` leaks across 20 adversarial probes), plus end-of-chapter spoken Recall and archival Memory Cards (`/cards`).

## Mid-Chapter Language Switching & Director Controls (Phases 8–9)
- **Live 4-Language Switching**: Translate menu in the reader header switches any chapter mid-playback across English, Hindi, Marathi (`mayura:v1`), and conversational Hinglish (`sarvam-105b-conversations`) while preserving character voices and spoiler guards.
- **Voice & Pace Director**: Per-character Bulbul v4 Flash voice persona swapping and `0.85×`–`1.25×` pace tuning with single-line audition previews (`/api/voice-preview`).

## Production Hardening, Caching & Editorial Overhaul (Dec 25–29)
- **Paper-First Editorial Design System & GSAP Motion**: Overhauled the entire app to a warm paper-first bookshop aesthetic (`#FAF9F6` canvas, `#FDFBF7` book pages, `#1A1918` ink, `Newsreader` + `IBM Plex Mono` + `Inter` + `JetBrains Mono`), featuring an oversized **Half-Page Tactile Book Reader** with synced multi-speaker pastel highlighter sweeps, Paper / Dark / E-Ink reader modes, a GSAP infinite **Book Cover Marquee**, and GSAP Flip reading-loop transitions.
- **Ambient Soundscapes (Dec 26)**: Procedural Web Audio API soundscapes (`Off · Rain · Fireplace · Night · Library`) integrated into `PlayerDock`, automatically ducked under character voices and muted while recording — zero runtime credits.
- **Spaced-Repetition Mastery Engine (Dec 27)**: Extended `MemoryCardData` with `New → 1d → 3d → 7d → Mastered` mastery intervals, **"Got it · Advance"** and **"Review again"** actions, `All / Due for review / Mastered` filters on `/cards`, due-count header indicators, and warm paper PNG bookplate exports.
- **"Catch Me Up" Recap & Shareable Moment Links (Dec 28)**: Added a spoiler-free 15-second **"Catch me up"** Narrator recap pill (`mode: "recap"` on `/api/ask`, strictly bounded to lines `1..currentLine`) plus `?line=N&lang=XX` deep-links and hover **"Copy link"** buttons on every unlocked line in `ScriptView`.
- **DB-Cached Translations, Atomic Circuit Breaker & QA**: RLS-protected `segment_translations` and `waitlist` tables, atomic `increment_usage` Postgres RPC, `maxDuration = 60` on AI routes, `src/proxy.ts` HTTP 404 enforcement, `robots.ts`, `sitemap.ts`, paper-first `opengraph-image.tsx`, `GET /api/health`, iOS Safari `MediaRecorder` hardening, and desktop keyboard shortcuts (`Space`, `←/→`, `A`/`M`).
