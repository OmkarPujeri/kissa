"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/languages";
import { PREVIEW_BY_LANGUAGE } from "@/lib/preview";
import type { LanguageCode } from "@/lib/schema";

const SPEAKER_BADGE_COLOR: Record<"ink" | "lion" | "rabbit" | "plum", string> = {
  ink: "#5C5449",
  lion: "#B45309",
  rabbit: "#1D4ED8",
  plum: "#0F766E",
};

export function StudioShowcase() {
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);
  const preview = PREVIEW_BY_LANGUAGE[language];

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

  return (
    <div className="space-y-6">
      {/* 4-language pill switcher */}
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        role="group"
        aria-label="Choose audiobook language"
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
                "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-all cursor-pointer",
                selected
                  ? "border-accent bg-accent text-accent-ink font-semibold"
                  : "border-border-strong bg-surface/70 text-ink/85 hover:border-ink/40 hover:bg-surface",
              ].join(" ")}
            >
              <span>{lang.nativeLabel}</span>
              {lang.nativeLabel !== lang.label ? (
                <span className={selected ? "text-xs text-accent-ink/75" : "text-xs text-muted"}>
                  {lang.label}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Open Parchment Book Page + Dark Cast Stage */}
      <div
        className="grid overflow-hidden rounded-2xl border border-border-strong bg-surface/90 lg:grid-cols-12"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        {/* Left: Warm cream printed book page */}
        <div className="bg-book-page p-6 text-book-ink sm:p-8 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-book-border pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-book-muted">
                {preview.author} · Chapter I
              </p>
              <h3 className="mt-1 font-story text-[24px] leading-tight text-book-ink sm:text-[28px]">
                {preview.book}
              </h3>
            </div>
            <span className="shrink-0 rounded-full border border-book-border bg-book-page-elevated px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-book-muted">
              {language === "hinglish" ? "Hinglish" : language}
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
            {preview.lines.map((line, idx) => {
              const active = idx === activeIdx;
              const speaking = active && isPlaying;
              const badgeColor = SPEAKER_BADGE_COLOR[line.color];
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => void playLine(idx)}
                  aria-current={active ? "true" : undefined}
                  className={[
                    "block w-full rounded-xl px-4 py-3.5 text-left transition-colors cursor-pointer",
                    active
                      ? "bg-book-highlight ring-1 ring-[#E2C275]"
                      : "hover:bg-book-page-elevated/70",
                  ].join(" ")}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]"
                      style={{ color: badgeColor }}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: badgeColor }}
                      />
                      {line.name}
                    </span>
                    {speaking ? (
                      <span className="inline-flex h-3 items-end gap-[2px]" aria-label="Speaking">
                        {[0, 180, 360].map((delay) => (
                          <span
                            key={delay}
                            className="eq-bar h-3 w-[2px] rounded-full bg-[#B45309]"
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-story text-[19px] leading-[1.6] text-book-ink sm:text-[20px]">
                    {line.text}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Full Cast panel & playback controls */}
        <div className="flex flex-col justify-between gap-6 border-t border-border p-6 sm:p-7 lg:col-span-5 lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <h4 className="font-story text-[22px] leading-snug text-ink">
                Full cast · 3 Sarvam voices
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Tap any line on the page or switch languages above. Every character keeps a distinct voice in English, Hindi, Marathi, and Hinglish.
              </p>
            </div>

            <div className="space-y-2.5">
              {preview.lines.map((line, idx) => {
                const active = idx === activeIdx;
                const speaking = active && isPlaying;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => void playLine(idx)}
                    className={[
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer",
                      active
                        ? "border-accent/60 bg-accent-soft"
                        : "border-border bg-paper/55 hover:border-border-strong",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={[
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-story text-sm font-semibold",
                          active ? "bg-accent text-accent-ink" : "bg-paper-elevated text-ink",
                        ].join(" ")}
                      >
                        {line.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{line.name}</p>
                        <p className="truncate text-xs text-muted">
                          {speaking ? "Speaking now" : active ? "Selected voice" : "Tap to audition"}
                        </p>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={[
                        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-border-strong text-ink",
                      ].join(" ")}
                    >
                      {speaking ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="4" width="4" height="16" rx="1" />
                          <rect x="14" y="4" width="4" height="16" rx="1" />
                        </svg>
                      ) : (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="translate-x-[0.5px]">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={playAll}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  {isPlaying ? (
                    <>
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </>
                  ) : (
                    <polygon points="6 4 20 12 6 20 6 4" />
                  )}
                </svg>
                {isPlaying ? "Pause scene" : "Play full cast"}
              </button>
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong px-4 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-white/5"
              >
                Try with your book →
              </Link>
            </div>
            {error ? (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            ) : (
              <p className="text-xs text-muted">
                Real audio synthesized with Sarvam Bulbul v4 Flash.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
