"use client";

import gsap from "gsap";
import { Flip } from "gsap/Flip";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip);
}

const LOOP_TABS = [
  {
    id: "listen",
    label: "Full-cast audio",
    title: "Every character in their own voice, across 4 languages",
    body: "Pick a classic from the shelf or upload a multi-page PDF. Kissa casts distinct Sarvam Bulbul v4 Flash voices for each speaker, switches mid-chapter between English, Hindi, Marathi, and Hinglish, and layers gentle ambient soundscapes underneath.",
    metricLabel: "Playback engine",
    metricValue: "4 languages · 2-line prefetch",
    ctaHref: "/listen",
    ctaLabel: "Browse the library",
    previewQuote:
      "“Oh my ears and whiskers, how late it's getting!” — switched live from English to Hindi or Marathi without losing your line.",
  },
  {
    id: "ask",
    label: "Spoiler-free Q&A",
    title: "Interrupt any character without ruining what comes next",
    body: "Hold the microphone or type a question in Hindi, Hinglish, Marathi, or English. The server sends Sarvam 105B only the lines up to your current paragraph.",
    metricLabel: "Spoiler boundary",
    metricValue: "Server-enforced up to current line",
    ctaHref: "/interact",
    ctaLabel: "See Voice Q&A examples",
    previewQuote:
      "“Hamid, why skip the clay toys?” — Hamid answers in his own voice using only what has happened at the Eid fair so far.",
  },
  {
    id: "remember",
    label: "Spaced recall",
    title: "Turn finished chapters into archival Memory Cards",
    body: "At the end of a part, answer two short spoken recall prompts in your own words. Kissa writes an archival cotton-paper Memory Card of what stuck, schedules spaced-repetition reviews (1d → 3d → 7d → Mastered), and advances your 2027 reading streak.",
    metricLabel: "Retention schedule",
    metricValue: "1d → 3d → 7d → Mastered",
    ctaHref: "/cards",
    ctaLabel: "Open Memory Cards",
    previewQuote:
      "Export any card as a crisp PNG bookplate, or tap Catch Me Up for a 15-second narrator recap before resuming.",
  },
] as const;

const FAQ_ITEMS = [
  {
    num: "01.",
    q: "How do character answers avoid spoilers?",
    a: "If you pause on line 14, the character gets only the first 14 lines of the story to answer your question.",
  },
  {
    num: "02.",
    q: "Can I upload my own PDF or snap a photo of a printed book page?",
    a: "Yes. Upload a multi-page PDF, snap a page photo, or paste up to 48,000 characters in Upload a Book. Sarvam Vision extracts the text, splits long books into manageable parts, locks one consistent cast across parts, and generates each part as you reach it.",
  },
  {
    num: "03.",
    q: "Which languages are supported for narration and voice questions?",
    a: "Kissa supports English, Hindi, Marathi, and conversational Hinglish. You can switch languages mid-chapter from the reader header, and ask voice questions in any mix of those languages via Saaras v4 codemix transcription.",
  },
  {
    num: "04.",
    q: "Do you store my voice recordings or uploaded PDFs?",
    a: "No. Microphone clips are streamed to Saaras v4 for transcription and immediately discarded. Uploaded PDFs and page photos are processed through Document AI and never stored as files. Memory Cards and reading streaks live locally in your browser.",
  },
  {
    num: "05.",
    q: "Does Kissa work on dark mode or E-Ink tablets?",
    a: "Every chapter reader includes a one-tap Paper, Dark, and E-Ink theme toggle. E-Ink mode switches to crisp high-contrast monochrome with zero drop shadows and disabled animations for BOOX and Daylight screens.",
  },
];

export function ReadingLoopTabs() {
  const [activeId, setActiveId] = useState<(typeof LOOP_TABS)[number]["id"]>("listen");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  const active = LOOP_TABS.find((t) => t.id === activeId) ?? LOOP_TABS[0];

  const handleSelect = (id: (typeof LOOP_TABS)[number]["id"]) => {
    if (id === activeId) return;
    if (pillRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flipStateRef.current = Flip.getState(pillRef.current);
    }
    setActiveId(id);
  };

  useLayoutEffect(() => {
    if (!flipStateRef.current) return;
    Flip.from(flipStateRef.current, {
      duration: 0.38,
      ease: "power3.out",
      absolute: false,
    });
    flipStateRef.current = null;
  }, [activeId]);

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h2 className="font-story text-[32px] leading-[1.12] tracking-[-0.02em] text-ink sm:text-[42px]">
          Built to help you finish—and keep—every book.
        </h2>

        {/* GSAP Flip gliding tab bar */}
        <div
          role="tablist"
          aria-label="How Kissa works"
          className="inline-flex w-fit items-center gap-1 rounded-full bg-paper-elevated p-1"
        >
          {LOOP_TABS.map((tab) => {
            const isSelected = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelect(tab.id)}
                className={[
                  "relative z-10 h-9 rounded-full px-4 text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                  isSelected ? "text-ink" : "text-muted hover:text-ink",
                ].join(" ")}
              >
                {isSelected ? (
                  <span
                    ref={pillRef}
                    data-flip-id="loop-tab-pill"
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full bg-surface shadow-xs"
                  />
                ) : null}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        key={active.id}
        className="grid gap-6 rounded-[24px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8 lg:grid-cols-12 lg:items-center"
      >
        <div className="space-y-4 lg:col-span-7">
          <h3 className="font-story text-[26px] leading-[1.2] tracking-[-0.015em] text-ink sm:text-[30px]">
            {active.title}
          </h3>
          <p className="max-w-[54ch] text-[15.5px] leading-[1.65] text-muted text-pretty">
            {active.body}
          </p>
          <div className="pt-1">
            <Link
              href={active.ctaHref}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-brand transition-opacity hover:opacity-75"
            >
              <span>{active.ctaLabel}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div className="rounded-[18px] border border-border bg-book-page p-5 sm:p-6 lg:col-span-5">
          <p className="font-mono text-[11px] text-ink-muted">{active.metricLabel}</p>
          <p className="mt-1 font-mono text-[13.5px] font-medium text-ink tabular-nums">
            {active.metricValue}
          </p>
          <p className="mt-4 border-t border-border pt-4 font-typewriter text-[14px] leading-[1.7] text-ink/90">
            {active.previewQuote}
          </p>
        </div>
      </div>
    </div>
  );
}

export function EditorialFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-[760px]">
      <h2
        id="faq-heading"
        className="font-story text-[32px] leading-[1.14] tracking-[-0.02em] text-ink sm:text-[40px]"
      >
        Questions, answered plainly.
      </h2>

      <div className="mt-8 divide-y divide-border border-y border-border">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.num} className="py-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-start justify-between gap-4 text-left cursor-pointer"
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-mono text-[13px] text-ink-muted tabular-nums">
                    {item.num}
                  </span>
                  <span className="text-[17px] font-medium leading-snug text-ink sm:text-[18px]">
                    {item.q}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted transition-transform duration-200"
                  style={{ transform: isOpen ? "rotate(45deg)" : "rotate(0deg)" }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>

              {isOpen ? (
                <p className="mt-3 pl-10 pr-6 text-[15px] leading-[1.68] text-muted text-pretty">
                  {item.a}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
