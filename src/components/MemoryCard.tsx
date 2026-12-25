"use client";

import Link from "next/link";
import { useState } from "react";
import { downloadMemoryCardPng, formatMemoryCardText } from "@/lib/memoryCardExport";

export interface MemoryCardData {
  storyId: string;
  storyTitle: string;
  savedAt: string;
  remembered: string[];
  missed: string[];
}

export interface MemoryCardProps {
  card: MemoryCardData;
  compact?: boolean;
  quizMode?: boolean;
  onClose?: () => void;
}

function formatCardDate(savedAt: string): string {
  if (!savedAt) return "";
  const parsed = new Date(savedAt);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

export function MemoryCard({
  card,
  compact = false,
  quizMode = false,
  onClose,
}: MemoryCardProps) {
  const dateLabel = formatCardDate(card.savedAt);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const totalPoints = card.remembered.length + card.missed.length;
  const retentionPct =
    totalPoints > 0 ? Math.round((card.remembered.length / totalPoints) * 100) : 100;
  const hideTakeaways = quizMode && !revealed;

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

  return (
    <article
      className="rounded-2xl border border-border-strong bg-surface p-5 font-sans text-ink"
      style={compact ? undefined : { boxShadow: "var(--shadow-card)" }}
    >
      <div className={compact ? "space-y-3" : "space-y-4"}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                Memory Card
              </span>
              {totalPoints > 0 ? (
                <span className="rounded-full border border-teal/30 bg-teal/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal tabular-nums">
                  {retentionPct}% recalled
                </span>
              ) : null}
            </div>
            {dateLabel ? (
              <time
                dateTime={card.savedAt}
                className="font-mono text-xs font-medium text-muted tabular-nums"
              >
                {dateLabel}
              </time>
            ) : null}
          </div>
          <h3 className="font-story text-[22px] leading-snug text-ink">
            {card.storyTitle}
          </h3>
        </div>

        {hideTakeaways ? (
          <div className="space-y-3 rounded-xl border border-accent/35 bg-paper/80 p-4 text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
              Quick Flashback Check
            </p>
            <p className="text-sm leading-relaxed text-ink">
              Pause for 10 seconds — can you name the {totalPoints || "key"} takeaway
              {totalPoints === 1 ? "" : "s"} from <span className="font-semibold">{card.storyTitle}</span>?
            </p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-accent px-4 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Reveal takeaways
            </button>
          </div>
        ) : (
          <>
            <section
              aria-label="What you remembered"
              className="space-y-2 rounded-xl border border-teal/25 bg-teal/10 p-3.5"
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-teal">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>What you remembered</span>
              </div>

              {card.remembered.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink marker:text-teal">
                  {card.remembered.map((item, idx) => (
                    <li key={`${idx}-${item}`}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-muted">
                  Nothing matched yet. That is okay, revisit the lines below.
                </p>
              )}
            </section>

            {card.missed.length > 0 ? (
              <section
                aria-label="Worth revisiting"
                className="space-y-2 rounded-xl border border-accent/30 bg-accent-soft p-3.5"
              >
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent">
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
                    <path d="M12 6v6l4 2" />
                    <circle cx="12" cy="12" r="9" />
                  </svg>
                  <span>Worth revisiting</span>
                </div>

                <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink marker:text-accent">
                  {card.missed.map((item, idx) => (
                    <li key={`${idx}-${item}`}>{item}</li>
                  ))}
                </ul>
              </section>
            ) : (
              <p className="px-1 text-sm font-medium text-teal">
                You caught every key point.
              </p>
            )}
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-paper px-3 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <svg
                width="12"
                height="12"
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
              <span>{downloaded ? "Saved PNG" : "Download PNG"}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-paper/60 px-3 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-ink"
            >
              <span>{copied ? "Copied!" : "Copy notes"}</span>
            </button>
          </div>

          {quizMode && revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(false)}
              className="cursor-pointer text-xs font-medium text-muted transition-colors hover:text-ink"
            >
              Hide again
            </button>
          ) : null}
        </div>

        {onClose ? (
          <div className="flex items-center justify-between gap-3 pt-1">
            <Link
              href="/cards"
              className="text-xs font-medium text-muted transition-colors hover:text-accent"
            >
              View all saved cards →
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="h-10 cursor-pointer rounded-full border border-border-strong bg-paper px-5 text-sm font-semibold text-ink transition-colors hover:bg-paper-elevated"
            >
              Done
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
