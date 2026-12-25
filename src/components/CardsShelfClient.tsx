"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MemoryCard } from "@/components/MemoryCard";
import { loadMemoryCards, type MemoryCardData } from "@/lib/memory";

export function CardsShelfClient() {
  const [cards, setCards] = useState<MemoryCardData[] | null>(null);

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
            Finish a chapter and answer two short recall questions to save your first card.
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
              Create a chapter
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {cards.map((card) => (
        <div key={card.storyId} className="flex flex-col gap-3">
          <MemoryCard card={card} compact />
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <Link
              href={`/story/${card.storyId}`}
              className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-4 h-9 text-sm font-semibold hover:bg-accent-hover transition-colors"
            >
              Open story
            </Link>
            <Link
              href={`/story/${card.storyId}?revisit=1`}
              className="inline-flex items-center justify-center rounded-full border border-border-strong bg-surface px-4 h-9 text-sm font-semibold text-brand hover:bg-paper-elevated transition-colors"
            >
              Revisit
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
