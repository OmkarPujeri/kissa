"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  COLOR_VAR,
  languageLabel,
  resolveCharacterColor,
  type StoryDetail,
} from "@/lib/types";

interface StudioShowcaseProps {
  stories: StoryDetail[];
}

const WASH_VAR: Record<string, string> = {
  ink: "var(--narrator-wash)",
  lion: "var(--lion-wash)",
  rabbit: "var(--rabbit-wash)",
  plum: "var(--plum-wash)",
};

export function StudioShowcase({ stories }: StudioShowcaseProps) {
  const [selectedStoryId, setSelectedStoryId] = useState(stories[0]?.id ?? "");
  const [activeSegIdx, setActiveSegIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const story = stories.find((s) => s.id === selectedStoryId) ?? stories[0];

  const charMeta = useMemo(() => {
    const map = new Map<
      string,
      { name: string; persona: string; colorKey: string; colorVar: string; washVar: string }
    >();
    if (!story) return map;
    let nonNarratorIdx = 0;
    for (const c of story.characters) {
      const colorKey = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      map.set(c.id, {
        name: c.name,
        persona: c.persona,
        colorKey,
        colorVar: COLOR_VAR[colorKey],
        washVar: WASH_VAR[colorKey] ?? "var(--narrator-wash)",
      });
    }
    return map;
  }, [story]);

  useEffect(() => {
    const elRef = audioRef;
    return () => {
      elRef.current?.pause();
    };
  }, []);

  if (!story) return null;

  const visibleSegments = story.segments.slice(0, 4);
  const activeSeg = story.segments[activeSegIdx] ?? story.segments[0];
  const activeChar = activeSeg ? charMeta.get(activeSeg.speakerId) : undefined;
  const progressPct =
    story.segments.length > 0 ? ((activeSegIdx + 1) / story.segments.length) * 100 : 0;

  const stopAudio = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
  };

  const selectStory = (id: string) => {
    stopAudio();
    setError(null);
    setSelectedStoryId(id);
    setActiveSegIdx(0);
  };

  const playSegment = async (idx: number) => {
    const seg = story.segments[idx];
    if (!seg?.audioUrl) return;
    setError(null);

    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;

    if (isPlaying && activeSegIdx === idx) {
      stopAudio();
      return;
    }

    setActiveSegIdx(idx);
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => {
      setIsPlaying(false);
      setError("Could not play audio. Open the reader to try again.");
    };

    try {
      if (audio.src !== seg.audioUrl) audio.src = seg.audioUrl;
      else audio.currentTime = 0;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setError("Tap play again to start audio.");
    }
  };

  const selectCharacter = (charId: string) => {
    const firstIdx = story.segments.findIndex((s) => s.speakerId === charId);
    if (firstIdx >= 0) {
      void playSegment(firstIdx);
    }
  };

  return (
    <div
      id="studio"
      className="rounded-[24px] bg-surface border border-border overflow-hidden scroll-mt-20"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left pane: Stories */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-5 flex flex-col justify-between gap-6 bg-[#fffdf9]">
          <div className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Stories
            </p>

            <ul className="space-y-2">
              {stories.map((s) => {
                const selected = s.id === story.id;
                let n = 0;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => selectStory(s.id)}
                      className={[
                        "w-full text-left rounded-xl p-3 border transition-colors cursor-pointer",
                        selected
                          ? "bg-paper-elevated border-border-strong"
                          : "bg-transparent border-transparent hover:bg-paper-elevated/60",
                      ].join(" ")}
                    >
                      <span className="block font-story text-[16px] leading-snug text-ink">
                        {s.title}
                      </span>
                      <span className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
                        <span>{languageLabel(s.language)}</span>
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          {s.characters.map((c) => {
                            const ck = resolveCharacterColor(c, n);
                            if (c.id !== "narrator") n++;
                            return (
                              <span
                                key={c.id}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: COLOR_VAR[ck] }}
                              />
                            );
                          })}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="text-xs text-muted tabular-nums">
            {story.segments.length} voiced lines · ready to play
          </p>
        </aside>

        {/* Center pane: Interactive Script */}
        <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-story text-[22px] sm:text-[24px] leading-tight text-ink">
              {story.title}
            </h2>
            <span className="text-xs font-medium text-muted bg-paper-elevated border border-border rounded-full px-3 py-1">
              Full cast
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {visibleSegments.map((seg) => {
              const meta = charMeta.get(seg.speakerId);
              const isCurrent = seg.idx === activeSegIdx;
              const isLinePlaying = isCurrent && isPlaying;

              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => void playSegment(seg.idx)}
                  className="w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isCurrent
                      ? (meta?.washVar ?? "var(--narrator-wash)")
                      : "var(--surface)",
                    borderColor: isCurrent ? "var(--border-strong)" : "var(--border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink bg-surface/90 border border-border rounded-full px-2.5 py-0.5">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: meta?.colorVar ?? "var(--ink)" }}
                      />
                      {meta?.name ?? seg.speakerId}
                    </span>

                    <span
                      className={[
                        "w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition-colors",
                        isCurrent
                          ? "bg-accent text-accent-ink"
                          : "bg-paper-elevated text-ink",
                      ].join(" ")}
                      aria-hidden="true"
                    >
                      {isLinePlaying ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="4" width="4" height="16" rx="1" />
                          <rect x="14" y="4" width="4" height="16" rx="1" />
                        </svg>
                      ) : (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" className="translate-x-[0.5px]">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      )}
                    </span>
                  </div>

                  <p className="font-story text-[17px] leading-[1.65] text-ink">
                    {seg.text}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right pane: Cast / Voice Inspector */}
        <aside className="lg:col-span-3 p-5 flex flex-col justify-between gap-6 bg-[#fffdf9]">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-story text-[18px] shrink-0"
                style={{ backgroundColor: activeChar?.colorVar ?? "var(--ink)" }}
                aria-hidden="true"
              >
                {(activeChar?.name ?? "N").slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Voice
                </p>
                <p className="font-story text-[20px] leading-tight text-ink truncate">
                  {activeChar?.name ?? "Narrator"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted">Persona</p>
              <div className="rounded-xl border border-border bg-surface p-3 text-sm leading-relaxed text-ink">
                {activeChar?.persona ?? "Storyteller"}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">Cast</p>
              <div className="flex flex-wrap gap-1.5">
                {story.characters.map((c) => {
                  const meta = charMeta.get(c.id);
                  const selected = activeSeg?.speakerId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectCharacter(c.id)}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-xs font-medium border transition-colors cursor-pointer",
                        selected
                          ? "bg-accent text-accent-ink border-accent"
                          : "bg-surface text-ink border-border hover:bg-paper-elevated",
                      ].join(" ")}
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: selected ? "#FFFFFF" : (meta?.colorVar ?? "var(--ink)"),
                        }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void playSegment(activeSegIdx)}
            className="w-full h-10 rounded-full border border-border-strong bg-surface text-sm font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
          >
            {isPlaying ? "Pause voice" : "Hear this voice"}
          </button>
        </aside>
      </div>

      {/* Bottom transport dock inside showcase */}
      <div className="px-5 py-3.5 border-t border-border bg-surface flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => void playSegment(activeSegIdx)}
            aria-label={isPlaying ? "Pause preview" : "Play preview"}
            className="w-9 h-9 rounded-full bg-accent text-accent-ink flex items-center justify-center hover:bg-accent-hover transition-colors cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[0.5px]">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            )}
          </button>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">
              {activeChar?.name ?? "Narrator"} · {story.title}
            </p>
            <p className="text-xs text-muted truncate">
              {error ?? languageLabel(story.language)}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-3 w-52 shrink-0">
          <div className="h-1 flex-1 rounded-full bg-paper-elevated overflow-hidden" aria-hidden="true">
            <div
              className="h-full bg-brand rounded-full transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs text-muted tabular-nums shrink-0">
            {activeSegIdx + 1} / {story.segments.length}
          </span>
        </div>

        <Link
          href={`/story/${story.id}`}
          className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-4 h-9 text-sm font-semibold hover:bg-accent-hover transition-colors shrink-0"
        >
          Open reader
        </Link>
      </div>
    </div>
  );
}
