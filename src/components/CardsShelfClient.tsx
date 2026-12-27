"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MemoryCard } from "@/components/MemoryCard";
import { ReadingLoopWidget } from "@/components/ReadingLoopWidget";
import { isCardDue, loadMemoryCards, reviewMemoryCard, type MemoryCardData } from "@/lib/memory";

type CardFilter = "all" | "due" | "mastered";

const SAMPLE_CARD: MemoryCardData = {
  storyId: "6c6a48ac-2030-47ca-b226-d3e257f64992",
  storyTitle: "Idgah",
  savedAt: "2026-12-25T10:00:00.000Z",
  remembered: [
    "Ramadan is over and the village children are getting ready for Eid.",
    "Hamid promises his grandmother he’ll be the first one home.",
  ],
  missed: ["Amina worries that Hamid has no shoes and might get lost in the crowd."],
};

export function CardsShelfClient() {
  const [cards, setCards] = useState<MemoryCardData[] | null>(null);
  const [filter, setFilter] = useState<CardFilter>("all");
  const gridRef = useRef<HTMLDivElement | null>(null);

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

  const stats = useMemo(() => {
    const list = cards ?? [];
    const dueCount = list.filter((c) => isCardDue(c)).length;
    const masteredCount = list.filter((c) => (c.masteryLevel ?? 0) >= 4).length;
    return { total: list.length, dueCount, masteredCount };
  }, [cards]);

  const visibleCards = useMemo(() => {
    const list = cards ?? [];
    if (filter === "due") return list.filter((c) => isCardDue(c));
    if (filter === "mastered") return list.filter((c) => (c.masteryLevel ?? 0) >= 4);
    return list;
  }, [cards, filter]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || visibleCards.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        grid.children,
        { y: 10 },
        {
          y: 0,
          duration: 0.4,
          stagger: { amount: 0.18 },
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, grid);
    return () => ctx.revert();
  }, [filter, visibleCards.length]);

  const handleReview = (storyId: string, outcome: "got-it" | "again") => {
    const updated = reviewMemoryCard(storyId, outcome);
    setCards(updated);
    window.dispatchEvent(new Event("storage"));
  };

  if (cards === null) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading memory cards">
        <div className="h-20 border-y border-border" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-72 rounded-[20px] bg-paper-elevated/60" />
          <div className="h-72 rounded-[20px] bg-paper-elevated/60" />
        </div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="space-y-10">
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-5">
            <h2 className="font-story text-[28px] leading-[1.15] tracking-[-0.02em] text-ink text-balance sm:text-[34px]">
              Make your first card
            </h2>
            <p className="text-[15.5px] leading-[1.65] text-muted text-pretty">
              After reading, choose <strong className="font-medium text-ink">Recall</strong>. Speak or type
              your answers, then save your card to review here.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/listen"
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-[14px] font-medium text-accent-ink transition-colors hover:bg-accent-hover"
              >
                Browse library
              </Link>
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-surface px-5 text-[14px] font-medium text-ink transition-colors hover:bg-paper-elevated"
              >
                Create audiobook
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <MemoryCard card={SAMPLE_CARD} author="Munshi Premchand" isSample />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ReadingLoopWidget variant="compact" />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="group"
          aria-label="Filter memory cards"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl bg-paper-elevated p-1"
        >
          {(
            [
              { id: "all", label: `All (${stats.total})` },
              { id: "due", label: `Due for review (${stats.dueCount})` },
              { id: "mastered", label: `Mastered (${stats.masteredCount})` },
            ] as const
          ).map((tab) => {
            const selected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(tab.id)}
                className={[
                  "h-10 rounded-full px-3.5 text-[13px] font-medium transition-colors cursor-pointer tabular-nums",
                  selected ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
                ].join(" ")}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCards.length === 0 ? (
        <div className="rounded-[20px] border border-border bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <p className="font-story text-[26px] text-ink">
            {filter === "due" ? "All caught up for today." : "No mastered cards yet."}
          </p>
          <p className="mt-1.5 text-sm text-muted">
            {filter === "due"
              ? "Check the dates on your cards to see when to review them."
              : "Review your cards as they become due and tap Got it to advance them to Mastered."}
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-full border border-border-strong bg-paper px-5 text-sm font-medium text-ink hover:bg-paper-elevated"
          >
            Show all cards
          </button>
        </div>
      ) : (
        <div ref={gridRef} className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {visibleCards.map((card) => (
            <div key={card.storyId} className="flex flex-col gap-3">
              <MemoryCard card={card} compact onReview={(outcome) => handleReview(card.storyId, outcome)} />
              <div className="flex items-center justify-between gap-3 px-1 text-[13.5px]">
                <Link
                  href={`/story/${card.storyId}`}
                  className="font-medium text-ink transition-colors hover:text-brand"
                >
                  Open chapter →
                </Link>
                {card.missed.length > 0 && (
                  <Link
                    href={`/story/${card.storyId}?revisit=1`}
                    className="text-muted underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    Revisit missed points
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
