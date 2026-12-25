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

interface ReadingLoopWidgetProps {
  /** Compact inline ledger for /cards; full split ledger with Memory Card preview on home. */
  variant?: "home" | "compact";
}

export function ReadingLoopWidget({ variant = "home" }: ReadingLoopWidgetProps) {
  const [progress, setProgress] = useState<ReadingProgressSnapshot | null>(null);
  const [latestCard, setLatestCard] = useState<MemoryCardData | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setProgress(loadReadingProgress());
      setLatestCard(loadMemoryCards()[0] ?? null);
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

  if (variant === "compact") {
    return (
      <section
        aria-label="2027 Reading Goal"
        className="border-y border-border py-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="font-story text-[26px] leading-none text-ink tabular-nums">
                {completedCount}{" "}
                <span className="text-muted">of {targetBooks} books in 2027</span>
              </p>
              <span className="text-[13.5px] text-muted tabular-nums">
                {streakDays > 0
                  ? `${streakDays}-day streak`
                  : "0-day streak"}
                {progress?.avgRecallPct !== null && progress?.avgRecallPct !== undefined
                  ? ` · ${progress.avgRecallPct}% avg recall`
                  : ""}
              </span>
            </div>

            <div className="h-[3px] w-full max-w-md overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${Math.max(completedCount > 0 ? 4 : 0, pct)}%` }}
              />
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {editingGoal ? (
              <>
                {GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSetTarget(preset)}
                    className={[
                      "h-8 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer tabular-nums",
                      preset === targetBooks
                        ? "bg-accent text-accent-ink font-semibold"
                        : "bg-surface text-muted hover:text-ink",
                    ].join(" ")}
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  className="ml-1 text-xs font-medium text-muted hover:text-ink cursor-pointer"
                >
                  Done
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEditingGoal(true)}
                className="inline-flex h-8 items-center text-xs font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink cursor-pointer"
              >
                Adjust 2027 goal
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="reading-goal-heading"
      className="border-y border-border py-8 sm:py-10"
    >
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Quiet editorial 2027 Reading Ledger (no card container, no pill soup) */}
        <div className="space-y-5 lg:col-span-6">
          <div className="space-y-2">
            <h2
              id="reading-goal-heading"
              className="font-story text-[30px] leading-[1.12] tracking-[-0.02em] text-ink text-balance sm:text-[34px]"
            >
              {completedCount} of {targetBooks} books remembered in 2027.
            </h2>
            <p className="max-w-[46ch] text-[15px] leading-[1.6] text-muted text-pretty">
              Finish any part, answer two spoken recall questions, and Kissa writes an archival
              Memory Card and extends your streak.
            </p>
          </div>

          <div className="max-w-md space-y-2.5">
            <div className="flex items-center justify-between text-[13px] tabular-nums">
              <span className="font-medium text-ink">
                {streakDays > 0
                  ? `${streakDays}-day reading streak`
                  : "Start Day 1 with your first recall"}
              </span>
              <span className="text-muted">
                {cardsCount} {cardsCount === 1 ? "card" : "cards"} · {pct}%
              </span>
            </div>

            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${Math.max(completedCount > 0 ? 5 : 0, pct)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {editingGoal ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs text-muted">2027 target:</span>
                  {GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSetTarget(preset)}
                      className={[
                        "h-7 rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer tabular-nums",
                        preset === targetBooks
                          ? "bg-accent text-accent-ink font-semibold"
                          : "bg-surface text-muted hover:text-ink",
                      ].join(" ")}
                    >
                      {preset} books
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setEditingGoal(false)}
                    className="ml-1 text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <Link
                    href="/cards"
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent transition-opacity hover:opacity-80"
                  >
                    <span>Open Memory Cards</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <span aria-hidden="true" className="text-border-strong">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingGoal(true)}
                    className="text-[13px] text-muted underline underline-offset-4 transition-colors hover:text-ink cursor-pointer"
                  >
                    Change 2027 goal
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Tangible Cotton-Paper Memory Card Specimen (real latest card or live example) */}
        <div className="lg:col-span-6">
          <div
            className="relative overflow-hidden rounded-xl bg-[#F6F1E7] p-5 text-[#181512] sm:p-6"
            style={{
              boxShadow:
                "0 20px 44px -18px rgba(2, 6, 14, 0.78), 0 2px 6px rgba(2, 6, 14, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.75)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#181512]/85"
            />

            <div className="flex items-baseline justify-between gap-4 border-b border-[#DCD3C2] pb-3">
              <div className="min-w-0">
                <p className="font-story text-[22px] leading-tight text-[#181512] truncate">
                  {latestCard ? latestCard.storyTitle : "Idgah"}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#6E6458]">
                  {latestCard
                    ? "Your latest Memory Card"
                    : "Example Memory Card · Munshi Premchand"}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[11.5px] font-medium text-[#1F5E43] tabular-nums">
                {latestCard
                  ? `${latestCard.remembered.length}/${
                      latestCard.remembered.length + latestCard.missed.length || 1
                    } recalled`
                  : "2/3 recalled"}
              </span>
            </div>

            <div className="space-y-3 py-3.5 text-[14px] leading-[1.55]">
              <div className="flex items-start gap-2.5 text-[#221E1A]">
                <span
                  aria-hidden="true"
                  className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#1F5E43]"
                />
                <span>
                  {latestCard?.remembered[0] ??
                    "Hamid carried only three paise and skipped clay toys and sweets at the Eid fair."}
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-[#5E554B]">
                <span
                  aria-hidden="true"
                  className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A4D17]"
                />
                <span>
                  {latestCard?.missed[0] ??
                    "To revisit: he haggled the six-paise iron tongs down to three so Dadi Amina's fingers would stop burning."}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#DCD3C2] pt-3 text-[12.5px]">
              <Link
                href={latestCard ? `/story/${latestCard.storyId}?revisit=1` : "/cards"}
                className="font-medium text-[#181512] underline underline-offset-4 transition-opacity hover:opacity-70"
              >
                {latestCard ? "Revisit this chapter →" : "See how Memory Cards work →"}
              </Link>
              <span className="font-story text-[12.5px] italic text-[#7B7063]">kissa</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
