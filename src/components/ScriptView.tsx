"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Character } from "@/lib/schema";
import { COLOR_VAR, resolveCharacterColor, type SegmentItem } from "@/lib/types";

interface ScriptViewProps {
  characters: Character[];
  segments: SegmentItem[];
  currentIndex: number;
  isPlaying: boolean;
  onSelectSegment: (index: number) => void;
}

const WASH_VAR: Record<string, string> = {
  ink: "var(--narrator-wash)",
  lion: "var(--lion-wash)",
  rabbit: "var(--rabbit-wash)",
  plum: "var(--plum-wash)",
};

export function ScriptView({
  characters,
  segments,
  currentIndex,
  isPlaying,
  onSelectSegment,
}: ScriptViewProps) {
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const characterMeta = useMemo(() => {
    const map = new Map<string, { name: string; colorVar: string; washVar: string }>();
    let nonNarratorIdx = 0;
    for (const c of characters) {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      map.set(c.id, {
        name: c.name,
        colorVar: COLOR_VAR[color],
        washVar: WASH_VAR[color] ?? "var(--narrator-wash)",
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

  return (
    <div className="w-full max-w-[66ch] mx-auto px-4 sm:px-6 pt-6 pb-36">
      <div
        className="rounded-2xl bg-surface border border-border p-3 sm:p-5 flex flex-col gap-2"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        {segments.map((seg, i) => {
          const meta = characterMeta.get(seg.speakerId) ?? {
            name: seg.speakerId,
            colorVar: "var(--ink)",
            washVar: "var(--narrator-wash)",
          };
          const isCurrent = i === currentIndex;
          const isPast = i < currentIndex;

          return (
            <button
              key={seg.id}
              ref={isCurrent ? activeLineRef : null}
              type="button"
              onClick={() => onSelectSegment(i)}
              aria-current={isCurrent ? "true" : undefined}
              style={{
                backgroundColor: isCurrent ? meta.washVar : undefined,
              }}
              className={[
                "scroll-mt-24 scroll-mb-36 w-full text-left rounded-xl px-4 py-3.5 border transition-colors min-h-[44px] cursor-pointer",
                isCurrent
                  ? "border-border-strong opacity-100"
                  : isPast
                    ? "bg-transparent border-transparent opacity-65 hover:opacity-95 hover:bg-paper-elevated/60"
                    : "bg-transparent border-transparent opacity-85 hover:opacity-100 hover:bg-paper-elevated/60",
              ].join(" ")}
            >
              <span className="flex items-center justify-between gap-3 mb-1.5">
                <span className="inline-flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.07em] uppercase">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.colorVar }}
                  />
                  <span style={{ color: meta.colorVar }}>{meta.name}</span>
                </span>

                <span className="inline-flex items-center gap-2 shrink-0">
                  {isCurrent && isPlaying ? (
                    <span
                      className="inline-flex items-end gap-[2px] h-3"
                      aria-label="Speaking"
                    >
                      <span
                        className="eq-bar w-[2px] h-3 rounded-full"
                        style={{ backgroundColor: meta.colorVar, animationDelay: "0ms" }}
                      />
                      <span
                        className="eq-bar w-[2px] h-3 rounded-full"
                        style={{ backgroundColor: meta.colorVar, animationDelay: "180ms" }}
                      />
                      <span
                        className="eq-bar w-[2px] h-3 rounded-full"
                        style={{ backgroundColor: meta.colorVar, animationDelay: "360ms" }}
                      />
                    </span>
                  ) : null}
                  <span className="text-[11px] font-medium text-muted tabular-nums">
                    {i + 1}
                  </span>
                </span>
              </span>

              <span className="block font-story text-[20px] sm:text-[22px] leading-[1.7] text-ink">
                {seg.text}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
