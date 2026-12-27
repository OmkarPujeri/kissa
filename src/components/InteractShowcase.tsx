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
  highlightBg: string;
  highlightAccent: string;
  highlightText: string;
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
    highlightBg: "var(--hl-a-bg)",
    highlightAccent: "var(--hl-a-accent)",
    highlightText: "var(--hl-a-text)",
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
    highlightBg: "var(--hl-b-bg)",
    highlightAccent: "var(--hl-b-accent)",
    highlightText: "var(--hl-b-text)",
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
    highlightBg: "var(--hl-narrator-bg)",
    highlightAccent: "var(--hl-narrator-accent)",
    highlightText: "var(--hl-narrator-text)",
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
    highlightBg: "var(--hl-c-bg)",
    highlightAccent: "var(--hl-c-accent)",
    highlightText: "var(--hl-c-text)",
  },
];

export function InteractShowcase({ storyIdBySlug }: { storyIdBySlug: Record<string, string> }) {
  const [activeId, setActiveId] = useState(EXCHANGES[0].id);
  const current = EXCHANGES.find((e) => e.id === activeId) ?? EXCHANGES[0];
  const targetStoryId = storyIdBySlug[current.storySlug];

  return (
    <div className="grid overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12">
      {/* Left: Book-page conversation preview */}
      <div className="space-y-6 bg-book-page p-6 sm:p-8 lg:col-span-7">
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
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer",
                  selected ? "bg-accent text-accent-ink" : "bg-paper-elevated text-muted hover:text-ink",
                ].join(" ")}
              >
                <span>{ex.character}</span>
                <span className={selected ? "text-accent-ink/75" : "text-ink-muted"}>· {ex.language}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <p className="font-story text-[24px] leading-tight text-ink">{current.bookTitle}</p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                {current.pausedAt} · Speaking with {current.character}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--hl-c-bg)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--hl-c-text)]">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
              Answers use the story so far
            </span>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-4">
            <p className="font-mono text-[11px] text-ink-muted">Example question</p>
            <p className="mt-1.5 text-[15.5px] leading-relaxed text-ink">“{current.question}”</p>
          </div>

          <div className="rounded-[16px] p-4 sm:p-5" style={{ backgroundColor: current.highlightBg }}>
            <span
              className="inline-flex items-center gap-2 font-mono text-[11px] font-medium"
              style={{ color: current.highlightText }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: current.highlightAccent }}
                aria-hidden="true"
              />
              {current.character} replies in character
            </span>
            <p className="mt-2 font-typewriter text-[16px] leading-[1.78] text-ink sm:text-[17px]">
              “{current.answer}”
            </p>
          </div>
        </div>
      </div>

      {/* Right: How interaction works */}
      <div className="flex flex-col justify-between gap-6 border-t border-border bg-surface p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
        <div className="space-y-5">
          <h3 className="font-story text-[28px] leading-tight">Try it in the reader</h3>
          <p className="leading-relaxed text-muted">
            Play a few lines and tap Ask to pause. Choose a character, then type or record your question.
          </p>
          <p className="leading-relaxed text-muted">
            Kissa gives the character only the lines up to your place in the chapter.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          {targetStoryId ? (
            <Link
              href={`/story/${targetStoryId}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Open {current.bookTitle} →
            </Link>
          ) : null}
          <Link
            href="/create"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-paper-elevated"
          >
            Create audiobook
          </Link>
        </div>
      </div>
    </div>
  );
}
