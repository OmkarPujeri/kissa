"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MemoryCard } from "@/components/MemoryCard";
import { ReadingLoopWidget } from "@/components/ReadingLoopWidget";
import { loadMemoryCards, type MemoryCardData } from "@/lib/memory";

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
      <div
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
        aria-busy="true"
        aria-label="Loading memory cards"
      >
        <div className="h-64 rounded-2xl border border-border bg-surface/70" />
        <div className="h-64 rounded-2xl border border-border bg-surface/70" />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="space-y-6">
        <ReadingLoopWidget />
        <section
          aria-label="Empty memory cards shelf"
          className="rounded-2xl border border-border-strong bg-surface p-8 sm:p-10 max-w-2xl"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-4">
            <h2 className="font-story text-[28px] leading-snug text-ink">
              No Memory Cards yet
            </h2>
            <p className="text-[16px] leading-[1.6] text-muted max-w-[48ch]">
              Finish a chapter and answer two short spoken recall questions to save your first card and start your 2027 streak.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/listen"
                className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-5 h-10 text-sm font-semibold hover:bg-accent-hover transition-colors"
              >
                Browse stories
              </Link>
              <Link
                href="/create"
                className="inline-flex items-center justify-center rounded-full border border-border-strong bg-paper px-5 h-10 text-sm font-semibold text-ink hover:bg-paper-elevated transition-colors"
              >
                Upload a book PDF
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const totalRemembered = cards.reduce((acc, c) => acc + c.remembered.length, 0);
  const totalPoints = cards.reduce((acc, c) => acc + c.remembered.length + c.missed.length, 0);
  const overallPct =
    totalPoints > 0 ? Math.round((totalRemembered / totalPoints) * 100) : 100;

  return (
    <div className="space-y-6">
      <ReadingLoopWidget />
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface/75 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <span className="font-medium text-ink">
            {cards.length} saved {cards.length === 1 ? "card" : "cards"}
          </span>
          <span className="font-mono text-xs text-teal tabular-nums">
            {overallPct}% average recall ({totalRemembered}/{totalPoints} key points)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setQuizMode((v) => !v)}
          aria-pressed={quizMode}
          className={[
            "inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors",
            quizMode
              ? "border-accent bg-accent text-accent-ink"
              : "border-border-strong bg-paper text-ink hover:border-accent hover:text-accent",
          ].join(" ")}
        >
          <span>{quizMode ? "Exit Flashback Quiz" : "Test Your Memory"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {cards.map((card) => (
          <div key={card.storyId} className="flex flex-col gap-3">
            <MemoryCard card={card} compact quizMode={quizMode} />
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <Link
                href={`/story/${card.storyId}`}
                className="inline-flex h-9 items-center justify-center rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                Open story
              </Link>
              <Link
                href={`/story/${card.storyId}?revisit=1`}
                className="inline-flex h-9 items-center justify-center rounded-full border border-border-strong bg-surface px-4 text-sm font-semibold text-brand transition-colors hover:bg-paper-elevated"
              >
                Revisit
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
