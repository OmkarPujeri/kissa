"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  loadMemoryCards,
  loadReadingProgress,
  saveReadingGoalTarget,
  type MemoryCardData,
  type ReadingProgressSnapshot,
} from "@/lib/memory";

const GOAL_PRESETS = [6, 12, 24, 52];

export function ReadingLoopWidget() {
  const [progress, setProgress] = useState<ReadingProgressSnapshot | null>(null);
  const [recentCards, setRecentCards] = useState<MemoryCardData[]>([]);
  const [editingGoal, setEditingGoal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setProgress(loadReadingProgress());
      setRecentCards(loadMemoryCards().slice(0, 2));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSetTarget = (target: number) => {
    saveReadingGoalTarget(target);
    setProgress(loadReadingProgress());
    setEditingGoal(false);
  };

  const targetBooks = progress?.targetBooks ?? 12;
  const completedCount = progress?.completedCount ?? 0;
  const streakDays = progress?.streakDays ?? 0;
  const cardsCount = progress?.cardsCount ?? 0;
  const pct = Math.min(100, Math.round((completedCount / Math.max(1, targetBooks)) * 100));

  return (
    <section
      aria-labelledby="reading-goal-heading"
      className="rounded-2xl border border-border-strong bg-surface/85 p-5 sm:p-6"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left: 2027 Reading Goal + Streak */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                2027 Reading Goal
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-teal tabular-nums">
                {streakDays > 0
                  ? `${streakDays}-day streak${progress?.activeToday ? " · active today" : ""}`
                  : "Start a streak today"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setEditingGoal((v) => !v)}
              className="font-mono text-[11px] text-muted underline underline-offset-4 transition-colors hover:text-ink cursor-pointer"
            >
              {editingGoal ? "Done" : "Edit goal"}
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="reading-goal-heading"
                className="font-story text-[26px] leading-tight text-ink sm:text-[30px]"
              >
                {completedCount} of {targetBooks} books remembered in 2027
              </h2>
              <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                {pct}%
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-paper-elevated">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${Math.max(completedCount > 0 ? 6 : 0, pct)}%` }}
              />
            </div>

            {editingGoal ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">Pick your 2027 target:</span>
                {GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSetTarget(preset)}
                    className={[
                      "h-7 rounded-full border px-3 font-mono text-[11px] transition-colors cursor-pointer",
                      preset === targetBooks
                        ? "border-accent bg-accent text-accent-ink font-semibold"
                        : "border-border-strong bg-paper text-muted hover:text-ink",
                    ].join(" ")}
                  >
                    {preset} books
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2.5 text-sm leading-relaxed text-muted">
                Every time you finish a part and answer a 30-second spoken recall, Kissa saves a
                Memory Card, counts it toward your 2027 goal, and extends your streak.
              </p>
            )}
          </div>
        </div>

        {/* Right: Memory Cards Preview / Quick Entry */}
        <div className="space-y-3 border-t border-border pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
              Memory Cards · {cardsCount} saved
              {progress?.avgRecallPct !== null && progress?.avgRecallPct !== undefined
                ? ` · ${progress.avgRecallPct}% avg recall`
                : ""}
            </span>
            <Link
              href="/cards"
              className="text-xs font-medium text-accent transition-opacity hover:opacity-80"
            >
              Open shelf →
            </Link>
          </div>

          {recentCards.length > 0 ? (
            <div className="space-y-2">
              {recentCards.map((card) => {
                const total = card.remembered.length + card.missed.length;
                const recallPct =
                  total > 0 ? Math.round((card.remembered.length / total) * 100) : 100;
                return (
                  <Link
                    key={card.storyId}
                    href={`/story/${card.storyId}?revisit=1`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-paper/75 px-3.5 py-2.5 transition-colors hover:border-accent/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-story text-[16px] text-ink">
                        {card.storyTitle}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {card.remembered[0] ?? card.missed[0] ?? "Saved recall takeaways"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-teal/30 bg-teal/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal tabular-nums">
                      {recallPct}%
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-paper/70 p-4">
              <p className="font-story text-[18px] leading-snug text-ink">
                No Memory Cards yet.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Listen to any 3-minute chapter, answer 2 spoken recall prompts, and your first
                Memory Card + Day 1 streak will appear here.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/listen"
                  className="inline-flex h-8 items-center rounded-full bg-accent px-3.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                >
                  Pick first chapter →
                </Link>
                <Link
                  href="/cards"
                  className="inline-flex h-8 items-center rounded-full border border-border-strong px-3.5 text-xs font-medium text-ink hover:border-ink/40"
                >
                  See Memory Cards
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
