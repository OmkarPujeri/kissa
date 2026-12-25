"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { COLOR_VAR, resolveCharacterColor, type StorySummary } from "@/lib/types";

interface PreviewLine {
  speakerName: string;
  speakerColor: string;
  text: string;
  audioUrl: string | null;
}

interface HeroPreviewProps {
  story: StorySummary;
  lines: PreviewLine[];
}

export function HeroPreview({ story, lines }: HeroPreviewProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audioElRef = audioRef;
    return () => {
      audioElRef.current?.pause();
    };
  }, []);

  const toggleSample = async (index: number, url: string | null) => {
    setActiveIdx(index);
    setAudioError(null);
    if (!url) return;

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    if (playingIdx === index) {
      audio.pause();
      setPlayingIdx(null);
      return;
    }

    audio.onended = () => setPlayingIdx(null);
    audio.onerror = () => {
      setPlayingIdx(null);
      setAudioError("Could not play sample audio. Open the story to listen.");
    };

    try {
      if (audio.src !== url) audio.src = url;
      else audio.currentTime = 0;
      await audio.play();
      setPlayingIdx(index);
    } catch {
      setPlayingIdx(null);
      setAudioError("Tap again to start audio playback.");
    }
  };

  let nonNarratorIdx = 0;

  return (
    <div
      className="rounded-2xl bg-surface border border-border overflow-hidden"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink truncate">{story.title}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          {story.characters.map((c) => {
            const color = resolveCharacterColor(c, nonNarratorIdx);
            if (c.id !== "narrator") nonNarratorIdx++;
            return (
              <span
                key={c.id}
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: COLOR_VAR[color] }}
              />
            );
          })}
        </div>
      </div>

      <div className="p-3 sm:p-4 flex flex-col gap-2">
        {lines.map((line, i) => {
          const isCurrent = activeIdx === i;
          const isPlaying = playingIdx === i;
          return (
            <button
              key={`${line.speakerName}-${i}`}
              type="button"
              onClick={() => void toggleSample(i, line.audioUrl)}
              className={[
                "w-full text-left rounded-xl p-3.5 border transition-colors cursor-pointer min-h-[44px]",
                isCurrent
                  ? "bg-paper border-border-strong"
                  : "bg-transparent border-transparent hover:bg-paper/70",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em]">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: line.speakerColor }}
                  />
                  <span style={{ color: line.speakerColor }}>{line.speakerName}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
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
                  {isPlaying ? "Playing" : "Hear line"}
                </span>
              </div>
              <p className="font-story text-[17px] leading-[1.6] text-ink">
                {line.text}
              </p>
            </button>
          );
        })}
      </div>

      {audioError ? (
        <p role="alert" aria-live="polite" className="px-5 pb-3 text-xs text-danger">
          {audioError}
        </p>
      ) : null}

      <div className="px-5 py-3.5 border-t border-border bg-paper/60 flex items-center justify-between gap-3">
        <span className="text-xs text-muted tabular-nums">
          {story.segmentCount} voiced lines
        </span>
        <Link
          href={`/story/${story.id}`}
          className="text-sm font-semibold text-leaf hover:text-leaf-hover inline-flex items-center gap-1 transition-colors"
        >
          Open story
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
