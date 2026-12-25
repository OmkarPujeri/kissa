"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Character, CharacterColor } from "@/lib/schema";
import { resolveCharacterColor, type SegmentItem } from "@/lib/types";

interface ScriptViewProps {
  characters: Character[];
  segments: SegmentItem[];
  currentIndex: number;
  isPlaying: boolean;
  spoilerLockEnabled: boolean;
  onToggleSpoilerLock: () => void;
  onSelectSegment: (index: number) => void;
}

const SPEAKER_STYLE: Record<
  CharacterColor,
  { text: string; dot: string; badgeBg: string; badgeBorder: string }
> = {
  ink: {
    text: "#F4C95D",
    dot: "#F4C95D",
    badgeBg: "rgba(244, 201, 93, 0.12)",
    badgeBorder: "rgba(244, 201, 93, 0.28)",
  },
  lion: {
    text: "#FBBF24",
    dot: "#F59E0B",
    badgeBg: "rgba(245, 158, 11, 0.14)",
    badgeBorder: "rgba(245, 158, 11, 0.3)",
  },
  rabbit: {
    text: "#93C5FD",
    dot: "#60A5FA",
    badgeBg: "rgba(96, 165, 250, 0.14)",
    badgeBorder: "rgba(96, 165, 250, 0.3)",
  },
  plum: {
    text: "#5EEAD4",
    dot: "#2DD4BF",
    badgeBg: "rgba(45, 212, 191, 0.14)",
    badgeBorder: "rgba(45, 212, 191, 0.3)",
  },
};

export function ScriptView({
  characters,
  segments,
  currentIndex,
  isPlaying,
  spoilerLockEnabled,
  onToggleSpoilerLock,
  onSelectSegment,
}: ScriptViewProps) {
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const characterMeta = useMemo(() => {
    const map = new Map<
      string,
      { name: string; text: string; dot: string; badgeBg: string; badgeBorder: string }
    >();
    let nonNarratorIdx = 0;
    for (const c of characters) {
      const key = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      map.set(c.id, {
        name: c.name,
        ...SPEAKER_STYLE[key],
      });
    }
    return map;
  }, [characters]);

  useEffect(() => {
    if (!activeLineRef.current) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeLineRef.current.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "center",
    });
  }, [currentIndex]);

  const hiddenCount = Math.max(0, segments.length - 1 - currentIndex);

  return (
    <article
      className="mx-auto w-full rounded-2xl border border-border bg-surface/75 px-3 py-5 text-ink backdrop-blur-sm sm:px-7 sm:py-7"
      style={{ boxShadow: "var(--shadow-card)" }}
      aria-label="Story script"
    >
      <div className="mx-auto max-w-[65ch]">
        {hiddenCount > 0 ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal/25 bg-teal/5 px-3.5 py-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-teal">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
              {spoilerLockEnabled
                ? `Spoiler Lock active · ${hiddenCount} upcoming ${hiddenCount === 1 ? "line" : "lines"} blurred`
                : `Spoiler blur paused · AI still locked to line ${currentIndex + 1}`}
            </span>
            <button
              type="button"
              onClick={onToggleSpoilerLock}
              aria-pressed={spoilerLockEnabled}
              className="rounded-full border border-teal/35 bg-paper/75 px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink transition-colors hover:border-teal cursor-pointer"
            >
              {spoilerLockEnabled ? "Reveal ahead" : "Blur ahead"}
            </button>
          </div>
        ) : null}

        <div className="space-y-2">
          {segments.map((seg, i) => {
            const meta = characterMeta.get(seg.speakerId) ?? {
              name: seg.speakerId,
              ...SPEAKER_STYLE.ink,
            };
            const isCurrent = i === currentIndex;
            const isPast = i < currentIndex;
            const isFuture = i > currentIndex;
            const isBlurred = isFuture && spoilerLockEnabled;

            return (
              <button
                key={seg.id}
                ref={isCurrent ? activeLineRef : null}
                type="button"
                onClick={() => onSelectSegment(i)}
                aria-current={isCurrent ? "true" : undefined}
                aria-label={
                  isBlurred
                    ? `Line ${i + 1} hidden by Spoiler Lock. Click to jump ahead and reveal.`
                    : undefined
                }
                className={[
                  "group relative block min-h-[44px] w-full scroll-mt-28 scroll-mb-40 rounded-xl px-4 py-3.5 text-left transition-all cursor-pointer sm:px-5 sm:py-4",
                  isCurrent
                    ? "bg-paper-elevated/95 ring-1 ring-accent/45"
                    : "hover:bg-paper-elevated/45",
                  isPast && !isCurrent ? "opacity-60 hover:opacity-95" : "",
                  isBlurred ? "border border-dashed border-border/70 bg-paper/35" : "",
                ].join(" ")}
              >
                <span className="mb-2 flex items-center justify-between gap-3">
                  <span
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em]",
                      isBlurred ? "opacity-55" : "",
                    ].join(" ")}
                    style={{
                      backgroundColor: meta.badgeBg,
                      borderColor: meta.badgeBorder,
                      color: meta.text,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    {isBlurred ? "Upcoming speaker" : meta.name}
                  </span>

                  <span className="inline-flex shrink-0 items-center gap-2">
                    {isCurrent && isPlaying ? (
                      <span className="inline-flex h-3 items-end gap-[2px]" aria-label="Speaking">
                        {[0, 180, 360].map((delay) => (
                          <span
                            key={delay}
                            className="eq-bar h-3 w-[2px] rounded-full bg-accent"
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </span>
                    ) : null}
                    {isBlurred ? (
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-teal/85">
                        Hidden · tap to skip here
                      </span>
                    ) : null}
                    <span className="font-mono text-[10px] text-muted tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </span>
                </span>

                <span
                  aria-hidden={isBlurred || undefined}
                  className={[
                    "block font-story text-[20px] leading-[1.78] transition-[filter,opacity] duration-300 sm:text-[22px]",
                    isCurrent ? "text-ink" : "text-ink/85",
                    isBlurred ? "select-none blur-[7px] opacity-40 group-hover:blur-[5px]" : "",
                  ].join(" ")}
                >
                  {seg.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
