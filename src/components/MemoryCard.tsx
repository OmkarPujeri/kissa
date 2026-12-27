"use client";

import Link from "next/link";
import { useState } from "react";
import {
  formatNextReview,
  getMasteryLabel,
  isCardDue,
  type MemoryCardData,
} from "@/lib/memory";
import { downloadMemoryCardPng, formatMemoryCardText } from "@/lib/memoryCardExport";

export type { MemoryCardData };

export interface MemoryCardProps {
  card: MemoryCardData;
  author?: string;
  isSample?: boolean;
  compact?: boolean;
  onReview?: (outcome: "got-it" | "again") => void;
  onClose?: () => void;
}

function formatCardDate(savedAt: string): string {
  if (!savedAt) return "";
  const parsed = new Date(savedAt);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function MemoryCard({
  card,
  author,
  isSample = false,
  compact = false,
  onReview,
  onClose,
}: MemoryCardProps) {
  const dateLabel = formatCardDate(card.savedAt);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [justReviewed, setJustReviewed] = useState<"got-it" | "again" | null>(null);

  const totalPoints = card.remembered.length + card.missed.length;
  const masteryLevel = card.masteryLevel ?? 0;
  const masteryLabel = getMasteryLabel(masteryLevel);
  const nextReviewLabel = formatNextReview(card);
  const dueNow = !isSample && isCardDue(card);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatMemoryCardText(card));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownload = () => {
    if (downloadMemoryCardPng(card)) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 1800);
    }
  };

  const handleReviewClick = (outcome: "got-it" | "again") => {
    if (!onReview) return;
    onReview(outcome);
    setJustReviewed(outcome);
    window.setTimeout(() => setJustReviewed(null), 2200);
  };

  return (
    <article
      className={[
        "relative overflow-hidden rounded-[20px] border border-border bg-book-page text-ink shadow-[var(--shadow-card)] transition-shadow",
        compact ? "p-5 sm:p-6" : "p-6 sm:p-7",
      ].join(" ")}
    >
      {/* Archival press header rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-ink/85"
      />

      {/* Header colophon */}
      <header className="flex items-baseline justify-between gap-4 border-b border-border pb-3.5">
        <div className="min-w-0">
          <h3 className="font-story text-[24px] leading-[1.15] tracking-[-0.02em] text-ink text-balance sm:text-[26px]">
            {card.storyTitle}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
            {author ? <span>{author}</span> : null}
            {isSample ? <span>Sample card</span> : null}
            {!isSample ? (
              <span
                className={[
                  "inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10.5px] font-medium",
                  masteryLevel >= 4
                    ? "bg-[var(--hl-c-bg)] text-[var(--hl-c-text)]"
                    : dueNow
                      ? "bg-[var(--hl-a-bg)] text-[var(--hl-a-text)]"
                      : "bg-paper-elevated text-muted",
                ].join(" ")}
              >
                {masteryLabel} · {nextReviewLabel}
              </span>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 text-right">
          {totalPoints > 0 ? (
            <p className="font-mono text-[12px] font-medium text-[var(--hl-c-text)] tabular-nums">
              {card.remembered.length}/{totalPoints} recalled
            </p>
          ) : null}
          {dateLabel ? (
            <time
              dateTime={card.savedAt}
              className="mt-0.5 block font-mono text-[11px] text-ink-muted tabular-nums"
            >
              {dateLabel}
            </time>
          ) : null}
        </div>
      </header>

      {/* Editorial takeaway ledger */}
      <div className="divide-y divide-border">
        <section aria-label="What you remembered" className="py-4">
          <h4 className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--hl-c-text)]">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Remembered</span>
          </h4>

          {card.remembered.length > 0 ? (
            <ul className="space-y-2 text-[14.5px] leading-[1.6] text-ink">
              {card.remembered.map((item, idx) => (
                <li key={`${idx}-${item}`} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-c-accent)]"
                  />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] leading-relaxed text-muted">
              No points matched yet. Revisit the chapter to lock them in.
            </p>
          )}
        </section>

        {card.missed.length > 0 ? (
          <section aria-label="Worth revisiting" className="py-4">
            <h4 className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--hl-narrator-text)]">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>To revisit next time</span>
            </h4>

            <ul className="space-y-2 text-[14.5px] leading-[1.6] text-muted">
              {card.missed.map((item, idx) => (
                <li key={`${idx}-${item}`} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hl-narrator-accent)]"
                  />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="py-3.5 text-[13.5px] font-medium text-[var(--hl-c-text)]">
            Every key point recalled cleanly.
          </p>
        )}
      </div>

      {/* Dec 27: Spaced Repetition Mastery Controls */}
      {onReview && !isSample ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3.5">
          <div className="flex items-center gap-1.5" aria-label={`Mastery stage ${masteryLevel} of 4`}>
            {[0, 1, 2, 3].map((step) => (
              <span
                key={step}
                className={[
                  "h-1.5 w-5 rounded-full transition-colors",
                  step < masteryLevel ? "bg-ink" : "bg-border-strong",
                ].join(" ")}
              />
            ))}
            <span className="ml-1.5 font-mono text-[10.5px] text-ink-muted tabular-nums">
              {justReviewed === "got-it"
                ? "Advanced"
                : justReviewed === "again"
                  ? "Reset to 1d"
                  : masteryLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleReviewClick("again")}
              className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border-strong bg-surface px-3 text-[12px] font-medium text-muted transition-colors hover:text-ink"
            >
              Review again
            </button>
            <button
              type="button"
              onClick={() => handleReviewClick("got-it")}
              className="inline-flex h-8 cursor-pointer items-center rounded-full bg-accent px-3.5 text-[12px] font-medium text-accent-ink transition-colors hover:bg-accent-hover"
            >
              {masteryLevel >= 4 ? "Keep sharp" : "Got it · Advance"}
            </button>
          </div>
        </div>
      ) : null}

      {/* Editorial footer controls */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 font-medium text-ink transition-opacity hover:opacity-65"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>{downloaded ? "Saved PNG" : "Save PNG"}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[32px] cursor-pointer items-center font-medium text-muted transition-colors hover:text-ink"
          >
            <span>{copied ? "Copied" : "Copy text"}</span>
          </button>
        </div>

        {onClose ? (
          <div className="flex items-center gap-3">
            <Link
              href="/cards"
              className="font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
            >
              All cards
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 cursor-pointer items-center rounded-full bg-accent px-4 text-[12px] font-medium text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Done
            </button>
          </div>
        ) : (
          <span className="font-story text-[13px] italic text-ink-muted">kissa</span>
        )}
      </footer>
    </article>
  );
}
