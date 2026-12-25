"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MemoryCard } from "@/components/MemoryCard";
import { ReadingLoopWidget } from "@/components/ReadingLoopWidget";
import { loadMemoryCards, type MemoryCardData } from "@/lib/memory";

const SAMPLE_CARD: MemoryCardData = {
  storyId: "6c6a48ac-2030-47ca-b226-d3e257f64992",
  storyTitle: "Idgah",
  savedAt: "2026-12-25T10:00:00.000Z",
  remembered: [
    "Hamid had only three paise for the Eid fair and skipped the clay toys and sweets his friends bought.",
    "He bought a pair of iron tongs so Dadi Amina's fingers would not burn while making rotis.",
  ],
  missed: [
    "The shopkeeper first asked six paise, and Hamid stood his ground to bargain it down to three.",
  ],
};

export function CardsShelfClient() {
  const [cards, setCards] = useState<MemoryCardData[] | null>(null);
  const [quizMode, setQuizMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setCards(loadMemoryCards());
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (cards === null) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading memory cards">
        <div className="h-20 border-y border-border" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-72 rounded-xl bg-surface/60" />
          <div className="h-72 rounded-xl bg-surface/60" />
        </div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="space-y-10">
        <ReadingLoopWidget variant="compact" />

        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-5">
            <h2 className="font-story text-[28px] leading-[1.15] tracking-[-0.02em] text-ink text-balance sm:text-[32px]">
              Your first Memory Card starts after one 3-minute chapter.
            </h2>
            <p className="text-[15.5px] leading-[1.65] text-muted text-pretty">
              At the end of any part, Kissa asks two short spoken recall questions in your own
              words. No grades or scores, just a clean card of what stuck and what is worth a
              second listen.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/listen"
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-[14px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                Pick a 3-min chapter
              </Link>
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong px-5 text-[14px] font-medium text-ink transition-colors hover:border-ink/40"
              >
                Upload a book PDF
              </Link>
            </div>

            <div className="border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setQuizMode((v) => !v)}
                aria-pressed={quizMode}
                className="inline-flex h-9 cursor-pointer items-center gap-2 text-[13.5px] font-medium text-accent transition-opacity hover:opacity-80"
              >
                <span>
                  {quizMode
                    ? "Show full sample notes"
                    : "Preview Flashback Quiz on the sample card →"}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <MemoryCard
              card={SAMPLE_CARD}
              author="Munshi Premchand"
              isSample
              quizMode={quizMode}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ReadingLoopWidget variant="compact" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="font-medium text-ink tabular-nums">
            {cards.length} saved {cards.length === 1 ? "card" : "cards"}
          </span>{" "}
          in this browser
        </p>

        <button
          type="button"
          onClick={() => setQuizMode((v) => !v)}
          aria-pressed={quizMode}
          className={[
            "inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors",
            quizMode
              ? "bg-accent text-accent-ink"
              : "border border-border-strong bg-surface text-ink hover:border-accent hover:text-accent",
          ].join(" ")}
        >
          {quizMode ? "Exit Flashback Quiz" : "Flashback Quiz"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {cards.map((card) => (
          <div key={card.storyId} className="flex flex-col gap-3">
            <MemoryCard card={card} compact quizMode={quizMode} />
            <div className="flex items-center justify-between gap-3 px-1 text-[13.5px]">
              <Link
                href={`/story/${card.storyId}`}
                className="font-medium text-ink transition-colors hover:text-accent"
              >
                Open chapter →
              </Link>
              <Link
                href={`/story/${card.storyId}?revisit=1`}
                className="text-muted underline underline-offset-4 transition-colors hover:text-ink"
              >
                Revisit missed points
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
