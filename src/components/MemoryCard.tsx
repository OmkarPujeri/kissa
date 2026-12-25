"use client";

import Link from "next/link";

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

export function MemoryCard({ card, compact = false, onClose }: MemoryCardProps) {
  const dateLabel = formatCardDate(card.savedAt);

  return (
    <article
      className="rounded-2xl border border-border-strong bg-surface p-5 font-sans text-ink"
      style={compact ? undefined : { boxShadow: "var(--shadow-card)" }}
    >
      <div className={compact ? "space-y-3" : "space-y-4"}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
              Memory Card
            </span>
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
