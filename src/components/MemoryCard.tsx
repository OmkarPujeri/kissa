"use client";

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
      className="rounded-2xl border border-border-strong bg-surface p-5 text-ink font-sans"
      style={compact ? undefined : { boxShadow: "var(--shadow-card)" }}
    >
      <div className={compact ? "space-y-3" : "space-y-4"}>
        {/* Header */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Memory Card
            </span>
            {dateLabel ? (
              <time
                dateTime={card.savedAt}
                className="text-xs font-medium text-muted tabular-nums"
              >
                {dateLabel}
              </time>
            ) : null}
          </div>
          <h3 className="font-story text-[22px] leading-snug text-ink">
            {card.storyTitle}
          </h3>
        </div>

        {/* What you remembered */}
        <section
          aria-label="What you remembered"
          className="rounded-xl border border-border bg-paper p-3.5 space-y-2"
          style={{ backgroundColor: "var(--narrator-wash)" }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="text-ink shrink-0"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>What you remembered</span>
          </div>

          {card.remembered.length > 0 ? (
            <ul className="space-y-1.5 pl-4 list-disc text-sm text-ink leading-relaxed marker:text-muted">
              {card.remembered.map((item, idx) => (
                <li key={`${idx}-${item}`}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted leading-relaxed">
              Nothing matched yet. That is okay, revisit the lines below.
            </p>
          )}
        </section>

        {/* Worth revisiting */}
        {card.missed.length > 0 ? (
          <section
            aria-label="Worth revisiting"
            className="rounded-xl border border-brand/20 bg-paper p-3.5 space-y-2"
            style={{ backgroundColor: "var(--lion-wash)" }}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-brand">
              <svg
                width="14"
                height="14"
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

            <ul className="space-y-1.5 pl-4 list-disc text-sm text-ink leading-relaxed marker:text-brand/70">
              {card.missed.map((item, idx) => (
                <li key={`${idx}-${item}`}>{item}</li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="text-sm font-medium text-muted px-1">
            You caught every key point.
          </p>
        )}

        {/* Optional Done action */}
        {onClose ? (
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-full border border-border-strong bg-surface text-sm font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
