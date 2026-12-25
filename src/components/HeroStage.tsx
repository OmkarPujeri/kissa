"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/languages";
import { PREVIEW_BY_LANGUAGE } from "@/lib/preview";
import type { LanguageCode } from "@/lib/schema";

const SPEAKER_ACCENT: Record<"ink" | "lion" | "rabbit" | "plum", { dot: string; text: string; bg: string }> = {
  ink: { dot: "#F4C95D", text: "#F4C95D", bg: "rgba(244, 201, 93, 0.14)" },
  lion: { dot: "#F59E0B", text: "#FBBF24", bg: "rgba(245, 158, 11, 0.14)" },
  rabbit: { dot: "#60A5FA", text: "#93C5FD", bg: "rgba(96, 165, 250, 0.14)" },
  plum: { dot: "#2DD4BF", text: "#5EEAD4", bg: "rgba(45, 212, 191, 0.14)" },
};

const WAVE_BARS = [38, 72, 52, 92, 64, 100, 48, 84, 60, 96, 54, 78, 42, 88, 66, 46];

export function HeroStage() {
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);
  const preview = PREVIEW_BY_LANGUAGE[language];

  // Gentle auto-highlight cycle while idle so the hero feels alive without hijacking playback
  useEffect(() => {
    if (isPlaying) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % preview.lines.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [isPlaying, preview.lines.length, language]);

  useEffect(() => {
    const audioRefLocal = audioRef;
    const tokenRefLocal = tokenRef;
    return () => {
      tokenRefLocal.current++;
      audioRefLocal.current?.pause();
    };
  }, []);

  const stop = () => {
    tokenRef.current++;
    audioRef.current?.pause();
    setIsPlaying(false);
  };

  const playLine = async (idx: number, continueAfter = false) => {
    const line = preview.lines[idx];
    if (!line) return;
    setError(null);
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "auto";
      audioRef.current = audio;
    }
    const audio = audioRef.current;
    const token = ++tokenRef.current;

    if (isPlaying && activeIdx === idx && !continueAfter) {
      stop();
      return;
    }

    setActiveIdx(idx);
    audio.onended = null;
    audio.onerror = null;

    try {
      if (audio.src !== line.audioUrl) audio.src = line.audioUrl;
      else audio.currentTime = 0;
      await audio.play();
      if (token !== tokenRef.current) return;
      setIsPlaying(true);

      audio.onended = () => {
        if (token !== tokenRef.current) return;
        const next = idx + 1;
        if (continueAfter && next < preview.lines.length) {
          void playLine(next, true);
        } else {
          setIsPlaying(false);
          if (next >= preview.lines.length) setActiveIdx(0);
        }
      };
    } catch {
      if (token !== tokenRef.current) return;
      setIsPlaying(false);
      setError("Tap play again to hear this line.");
    }
  };

  const changeLanguage = (code: LanguageCode) => {
    stop();
    setLanguage(code);
    setActiveIdx(0);
    setError(null);
  };

  const playAll = () => {
    if (isPlaying) {
      stop();
      return;
    }
    void playLine(activeIdx, true);
  };

  const currentLine = preview.lines[activeIdx] ?? preview.lines[0];
  const currentAccent = SPEAKER_ACCENT[currentLine.color];

  return (
    <div
      id="hero-stage"
      className="relative overflow-hidden rounded-2xl border border-border-strong bg-surface/90 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      {/* Top hairline scan beam animation */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[1px] overflow-hidden">
        <div
          className="stage-beam h-full w-1/2"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(244,201,93,0.9), transparent)",
          }}
        />
      </div>

      {/* Studio Top Bar: File Pill + 4-Language Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-paper/75 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-[11px] font-medium text-ink">
              alice-chapter-1.pdf
            </p>
            <p className="font-mono text-[10px] text-muted">
              3 voices cast · Sarvam Bulbul v4
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-1 rounded-full border border-border bg-surface p-0.5"
          role="group"
          aria-label="Choose preview language"
        >
          {LANGUAGES.map((lang) => {
            const selected = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                aria-pressed={selected}
                onClick={() => changeLanguage(lang.code)}
                className={[
                  "h-7 rounded-full px-2.5 text-[12px] font-medium transition-colors cursor-pointer sm:px-3",
                  selected
                    ? "bg-accent font-semibold text-accent-ink"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                {lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Multi-Voice Script Lines */}
      <div key={language} className="script-swap divide-y divide-border px-4 py-2 sm:px-5">
        {preview.lines.map((line, idx) => {
          const active = idx === activeIdx;
          const speaking = active && isPlaying;
          const style = SPEAKER_ACCENT[line.color];
          return (
            <button
              key={line.id}
              type="button"
              onClick={() => void playLine(idx)}
              aria-current={active ? "true" : undefined}
              className={[
                "group flex w-full items-start justify-between gap-3 py-3.5 text-left transition-colors cursor-pointer",
                active ? "opacity-100" : "opacity-60 hover:opacity-95",
              ].join(" ")}
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em]"
                    style={{ backgroundColor: style.bg, color: style.text }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: style.dot }}
                    />
                    {line.name}
                  </span>
                  {speaking ? (
                    <span className="inline-flex h-2.5 items-end gap-[2px]" aria-label="Speaking">
                      {[0, 160, 320].map((delay) => (
                        <span
                          key={delay}
                          className="eq-bar h-2.5 w-[2px] rounded-full bg-accent"
                          style={{ animationDelay: `${delay}ms` }}
                        />
                      ))}
                    </span>
                  ) : null}
                </div>
                <p className="font-story text-[18px] leading-[1.52] text-ink sm:text-[19px]">
                  {line.text}
                </p>
              </div>

              <span
                aria-hidden="true"
                className={[
                  "mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                  active
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-border-strong bg-paper/60 text-muted group-hover:text-ink",
                ].join(" ")}
              >
                {speaking ? (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                ) : (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" className="translate-x-[0.5px]">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Acoustic Visualizer + Direct Studio Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-paper/75 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={playAll}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {isPlaying ? (
                <>
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </>
              ) : (
                <polygon points="6 4 20 12 6 20 6 4" />
              )}
            </svg>
            {isPlaying ? "Pause cast" : "Hear full cast"}
          </button>

          {/* Acoustic Waveform Bars */}
          <div className="hidden h-6 items-center gap-[3px] sm:flex" aria-hidden="true">
            {WAVE_BARS.map((height, i) => (
              <span
                key={i}
                className={[
                  "w-[2.5px] rounded-full transition-colors",
                  isPlaying ? "wave-active" : "wave-idle",
                ].join(" ")}
                style={{
                  height: `${Math.round((height / 100) * 20)}px`,
                  backgroundColor: isPlaying ? currentAccent.dot : "rgba(244, 239, 230, 0.3)",
                  animationDelay: `${(i % 7) * 110}ms`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {error ? (
            <span className="text-xs text-danger" role="alert">
              {error}
            </span>
          ) : (
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent transition-opacity hover:opacity-85"
            >
              <span>Upload your PDF</span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
