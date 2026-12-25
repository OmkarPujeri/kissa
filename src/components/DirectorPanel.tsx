"use client";

import { useEffect, useRef, useState } from "react";
import type { Character, LanguageCode } from "@/lib/schema";
import type { SegmentItem } from "@/lib/types";
import { resolveVoice, VOICE_CATALOG } from "@/lib/voices";

interface DirectorPanelProps {
  characters: Character[];
  segments: SegmentItem[];
  activeLanguage: LanguageCode;
  voiceOverrides: Record<string, string>;
  paceOverrides: Record<string, number>;
  onChangeVoice: (characterId: string, voiceId: string) => void;
  onChangePace: (characterId: string, pace: number) => void;
  onResetAll: () => void;
}

function pickSampleLine(character: Character, segments: SegmentItem[]): string {
  const match = segments.find((s) => s.speakerId === character.id && s.text.trim().length > 0);
  const fallback = segments[0]?.text ?? `Hello, I am ${character.name}.`;
  const raw = (match?.text ?? fallback).trim();
  // Keep audition strictly scoped to a single short line (<= 160 chars) to protect TTS credits
  if (raw.length <= 160) return raw;
  const cut = raw.slice(0, 157);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

export function DirectorPanel({
  characters,
  segments,
  activeLanguage,
  voiceOverrides,
  paceOverrides,
  onChangeVoice,
  onChangePace,
  onResetAll,
}: DirectorPanelProps) {
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);

  const voices = VOICE_CATALOG[activeLanguage] ?? VOICE_CATALOG["en-IN"];
  const hasCustomizations =
    Object.keys(voiceOverrides).length > 0 || Object.keys(paceOverrides).length > 0;

  useEffect(() => {
    const audioEl = audioRef;
    const tok = tokenRef;
    return () => {
      tok.current++;
      audioEl.current?.pause();
    };
  }, []);

  const stopPreview = () => {
    tokenRef.current++;
    audioRef.current?.pause();
    setPreviewingId(null);
    setPlayingId(null);
  };

  const auditionCharacter = async (character: Character) => {
    if (playingId === character.id) {
      stopPreview();
      return;
    }

    stopPreview();
    setError(null);
    const token = ++tokenRef.current;
    setPreviewingId(character.id);

    const speaker = voiceOverrides[character.id] ?? resolveVoice(character, activeLanguage);
    const pace = paceOverrides[character.id] ?? 1.0;
    const sampleText = pickSampleLine(character, segments);

    try {
      const res = await fetch("/api/voice-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sampleText,
          language: activeLanguage,
          speaker,
          pace,
        }),
      });
      const data = (await res.json()) as { audioUrl?: string; error?: string };
      if (token !== tokenRef.current) return;

      if (!res.ok || !data.audioUrl) {
        setPreviewingId(null);
        setError(data.error ?? "Could not play preview right now.");
        return;
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.preload = "auto";
      }
      const audio = audioRef.current;
      audio.src = data.audioUrl;
      audio.currentTime = 0;
      audio.onended = () => {
        if (token !== tokenRef.current) return;
        setPlayingId(null);
      };
      await audio.play();
      if (token !== tokenRef.current) return;
      setPreviewingId(null);
      setPlayingId(character.id);
    } catch {
      if (token !== tokenRef.current) return;
      setPreviewingId(null);
      setError("Network error while auditioning voice.");
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-story text-[24px] leading-none text-ink">
            Voice &amp; Pace Director
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Swap any character&apos;s Bulbul v4 voice or tune speaking pace (0.85x to 1.25x). Previews
            audition one short line.
          </p>
        </div>
        {hasCustomizations ? (
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onResetAll();
            }}
            className="shrink-0 rounded-full border border-border-strong px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:border-ink/40 hover:text-ink cursor-pointer"
          >
            Reset
          </button>
        ) : null}
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {error ? (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}

        {characters.map((character) => {
          const currentVoice =
            voiceOverrides[character.id] ?? resolveVoice(character, activeLanguage);
          const currentPace = paceOverrides[character.id] ?? 1.0;
          const isLoading = previewingId === character.id;
          const isPlaying = playingId === character.id;

          return (
            <div
              key={character.id}
              className="space-y-3 rounded-xl border border-border bg-paper/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{character.name}</p>
                  <p className="truncate text-[11px] text-muted">{character.persona}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void auditionCharacter(character)}
                  disabled={isLoading}
                  className={[
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50",
                    isPlaying
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-border-strong bg-surface text-ink hover:border-accent hover:text-accent",
                  ].join(" ")}
                >
                  {isLoading ? (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : isPlaying ? (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[0.5px]">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  )}
                  <span>{isLoading ? "Loading" : isPlaying ? "Stop" : "Preview"}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor={`voice-${character.id}`}
                    className="mb-1 block font-mono text-[10px] uppercase tracking-[0.07em] text-muted"
                  >
                    Voice persona
                  </label>
                  <select
                    id={`voice-${character.id}`}
                    value={currentVoice}
                    onChange={(e) => onChangeVoice(character.id, e.target.value)}
                    className="h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.tone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor={`pace-${character.id}`}
                      className="font-mono text-[10px] uppercase tracking-[0.07em] text-muted"
                    >
                      Speaking pace
                    </label>
                    <span className="font-mono text-[11px] font-medium text-accent tabular-nums">
                      {currentPace.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id={`pace-${character.id}`}
                    type="range"
                    min={0.85}
                    max={1.25}
                    step={0.05}
                    value={currentPace}
                    onChange={(e) => onChangePace(character.id, Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-paper-elevated accent-accent"
                  />
                </div>
              </div>
            </div>
          );
        })}

        <p className="text-[11px] leading-relaxed text-muted">
          Changes apply automatically to the next played line. Cached by voice, language, and pace.
        </p>
      </div>
    </div>
  );
}
