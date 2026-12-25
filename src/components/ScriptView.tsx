"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Character } from "@/lib/schema";
import { COLOR_VAR, resolveCharacterColor, type SegmentItem } from "@/lib/types";

interface ScriptViewProps {
  characters: Character[];
  segments: SegmentItem[];
  currentIndex: number;
  isActive: boolean;
  onSelectSegment: (index: number) => void;
}

export function ScriptView({
  characters,
  segments,
  currentIndex,
  isActive,
  onSelectSegment,
}: ScriptViewProps) {
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const characterMeta = useMemo(() => {
    const map = new Map<string, { name: string; colorVar: string }>();
    let nonNarratorIdx = 0;
    for (const c of characters) {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      map.set(c.id, { name: c.name, colorVar: COLOR_VAR[color] });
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
    <div className="w-full max-w-[62ch] mx-auto px-5 pt-6 pb-40 flex flex-col gap-5">
      {segments.map((seg, i) => {
        const meta = characterMeta.get(seg.speakerId) ?? {
          name: seg.speakerId,
          colorVar: "var(--color-ink)",
        };
        const isCurrent = i === currentIndex;
        const isNarrator = seg.speakerId === "narrator";

        return (
          <button
            key={seg.id}
            ref={isCurrent ? activeLineRef : null}
            type="button"
            onClick={() => onSelectSegment(i)}
            aria-current={isCurrent ? "true" : undefined}
            className={[
              "group relative text-left rounded-md pl-4 pr-3 py-2 -ml-4 transition-opacity min-h-[44px]",
              "hover:opacity-100 focus-visible:opacity-100 cursor-pointer",
              isCurrent ? "opacity-100 bg-paper-elevated/70" : "opacity-55",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full transition-opacity"
              style={{
                backgroundColor: meta.colorVar,
                opacity: isCurrent ? 1 : 0.25,
              }}
            />

            <span
              className="block font-sans text-[12px] font-semibold tracking-[0.08em] uppercase mb-1"
              style={{ color: isCurrent || !isNarrator ? meta.colorVar : "var(--color-muted)" }}
            >
              {meta.name}
              {isCurrent && isActive ? (
                <span className="ml-2 font-normal tracking-normal normal-case text-muted">
                  · Speaking
                </span>
              ) : null}
            </span>

            <span
              className="block font-story text-[20px] sm:text-[22px] leading-[1.7] text-ink"
              style={isCurrent && !isNarrator ? { color: "var(--color-ink)" } : undefined}
            >
              {seg.text}
            </span>
          </button>
        );
      })}
    </div>
  );
}
