"use client";

import Link from "next/link";
import { useState } from "react";

interface DemoExchange {
  id: string;
  bookTitle: string;
  language: string;
  character: string;
  pausedAt: string;
  question: string;
  answer: string;
  storySlug: string;
}

const EXCHANGES: DemoExchange[] = [
  {
    id: "sherlock",
    bookTitle: "A Scandal in Bohemia",
    language: "Hinglish",
    character: "Sherlock Holmes",
    pausedAt: "Paused at line 14",
    question: "Holmes, tumhe kaise pata chala ki Watson phir se practice kar raha hai?",
    answer:
      "Simple observation: tumhare jooton par fresh mud hai, aur coat ki pocket mein stethoscope ka outline saaf dikhta hai. Abhi tak ki kahani mein bas itna hi!",
    storySlug: "sherlock-bohemia",
  },
  {
    id: "alice",
    bookTitle: "Alice in Wonderland",
    language: "English",
    character: "White Rabbit",
    pausedAt: "Paused at line 06",
    question: "Why are you checking your pocket watch in such a hurry?",
    answer:
      "Oh my ears and whiskers! The Duchess will have my head if I keep her waiting a minute longer, so I cannot stop to explain what lies further down the tunnel!",
    storySlug: "alice-wonderland",
  },
  {
    id: "idgah",
    bookTitle: "Idgah",
    language: "Hindi",
    character: "Hamid",
    pausedAt: "Paused at line 18",
    question: "हामिद, तुमने मिठाई या खिलौने क्यों नहीं खरीदे?",
    answer:
      "मिठाई तो एक पल में खत्म हो जाएगी और मिट्टी के खिलौने टूट जाएँगे। दादी के हाथ तवे से जलते हैं, इसलिए चिमटा उनके बहुत काम आएगा।",
    storySlug: "idgah",
  },
  {
    id: "shyam",
    bookTitle: "Shyamchi Aai",
    language: "Marathi",
    character: "Aai",
    pausedAt: "Paused at line 11",
    question: "आई, पाय धुण्याची ही गोष्ट तू श्यामला का सांगितली?",
    answer:
      "श्याम, पायाला जशी घाण लागू नये म्हणून आपण जपतो, तसंच मनालाही वाईट विचारांची घाण लागू देऊ नये, हेच मला त्याला समजावायचं होतं.",
    storySlug: "shyamchi-aai",
  },
];

export function InteractShowcase({ storyIdBySlug }: { storyIdBySlug: Record<string, string> }) {
  const [activeId, setActiveId] = useState(EXCHANGES[0].id);
  const current = EXCHANGES.find((e) => e.id === activeId) ?? EXCHANGES[0];
  const targetStoryId = storyIdBySlug[current.storySlug];

  return (
    <div
      className="grid overflow-hidden rounded-2xl border border-border-strong bg-surface/90 lg:grid-cols-12"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      {/* Left: Interactive conversation preview */}
      <div className="space-y-6 p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Interactive story examples">
          {EXCHANGES.map((ex) => {
            const selected = ex.id === activeId;
            return (
              <button
                key={ex.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(ex.id)}
                className={[
                  "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer",
                  selected
                    ? "border-accent bg-accent text-accent-ink font-semibold"
                    : "border-border-strong bg-paper/60 text-muted hover:text-ink",
                ].join(" ")}
              >
                <span>{ex.character}</span>
                <span className={selected ? "text-accent-ink/75" : "text-muted/75"}>
                  · {ex.language}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="font-story text-[22px] leading-tight text-ink">{current.bookTitle}</p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                {current.pausedAt} · Talking to {current.character}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-teal">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
              Zero spoilers
            </span>
          </div>

          {/* Listener question bubble */}
          <div className="rounded-xl border border-border bg-paper/75 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              You asked by voice
            </p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
              “{current.question}”
            </p>
          </div>

          {/* Character reply */}
          <div className="rounded-xl border border-accent/35 bg-accent-soft p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                {current.character} replies in voice
              </span>
              <span className="font-mono text-[10px] text-muted">
                Knows only up to your line
              </span>
            </div>
            <p className="mt-2 font-story text-[20px] leading-[1.6] text-ink">
              “{current.answer}”
            </p>
          </div>
        </div>
      </div>

      {/* Right: How interaction works + Memory Cards */}
      <div className="flex flex-col justify-between gap-6 border-t border-border bg-paper/45 p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
        <div className="space-y-5">
          <h3 className="font-story text-[26px] leading-[1.15] text-ink">
            Pause any line. Ask anything. Remember what mattered.
          </h3>

          <ul className="space-y-4 text-sm leading-relaxed text-muted">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-accent ring-1 ring-border-strong">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" x2="12" y1="19" y2="22" />
                </svg>
              </span>
              <div>
                <p className="font-semibold text-ink">Ask by voice in 4 languages</p>
                <p className="mt-0.5">
                  Speak in English, Hindi, Hinglish, or Marathi. Saaras v4 transcribes and the character replies in their own voice.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-teal ring-1 ring-border-strong">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                </svg>
              </span>
              <div>
                <p className="font-semibold text-ink">Strict spoiler boundary</p>
                <p className="mt-0.5">
                  Characters only receive the story up to your current paragraph, so plot twists stay protected.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-border-strong">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="14" height="18" x="5" y="3" rx="2" />
                  <path d="M9 8h6M9 12h6M9 16h4" />
                </svg>
              </span>
              <div>
                <p className="font-semibold text-ink">Chapter Memory Cards</p>
                <p className="mt-0.5">
                  Finish a chapter with two quick voice or text prompts to save what you remembered, with no grades and no pressure.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          {targetStoryId ? (
            <Link
              href={`/story/${targetStoryId}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Try asking {current.character} live →
            </Link>
          ) : null}
          <Link
            href="/create"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong px-4 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-white/5"
          >
            Create your own audiobook
          </Link>
        </div>
      </div>
    </div>
  );
}
