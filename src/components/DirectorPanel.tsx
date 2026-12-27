"use client";

import { AudioLines, Pause, Play } from "lucide-react";
import { DELIVERIES, type Delivery } from "@/lib/performance";
import { useEffect, useRef, useState } from "react";
import type { Character, LanguageCode } from "@/lib/schema";
import type { SegmentItem } from "@/lib/types";
import { VOICE_CATALOG } from "@/lib/voices";

interface DirectorPanelProps {
  characters: Character[];
  currentIndex: number;
  cast: Record<string, string>;
  expressive: boolean;
  deliveryOverrides: Record<string, Delivery>;
  onChangeReading: (value: boolean) => void;
  onChangeDelivery: (id: string, delivery?: Delivery) => void;
  resolveLine: (segment: SegmentItem) => Promise<string>;
  segments: SegmentItem[];
  activeLanguage: LanguageCode;
  voiceOverrides: Record<string, string>;
  paceOverrides: Record<string, number>;
  onChangeVoice: (characterId: string, voiceId: string) => void;
  onChangePace: (characterId: string, pace: number) => void;
  onResetAll: () => void;
}

function shortSample(text: string): string {
  const raw = text.trim();
  if (raw.length <= 160) return raw;
  const cut = raw.slice(0, 157);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

export function DirectorPanel({
  characters,
  currentIndex,
  cast,
  expressive,
  deliveryOverrides,
  onChangeReading,
  onChangeDelivery,
  resolveLine,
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
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);

  const current = segments[currentIndex];
  const speakerName = characters.find((c) => c.id === current?.speakerId)?.name;
  const voices = VOICE_CATALOG[activeLanguage] ?? VOICE_CATALOG["en-IN"];
  const hasCustomizations =
    Object.keys(voiceOverrides).length > 0 || Object.keys(paceOverrides).length > 0 ||
    Object.keys(deliveryOverrides).length > 0;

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
    setError(null);
  };

  const sampleUrl = async (character: Character) => {
    const id = character.id;
    const line = current?.speakerId === id ? current : segments.find((s) => s.speakerId === id);
    if (line?.audioUrl && !voiceOverrides[id] && paceOverrides[id] === undefined) return line.audioUrl;
    const response = await fetch("/api/voice-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: shortSample(line?.text ?? `Hello, I am ${character.name}.`),
        language: activeLanguage,
        speaker: voiceOverrides[id] ?? cast[id],
        pace: paceOverrides[id] ?? line?.pace ?? 1,
        delivery: line?.delivery,
      }),
    });
    const data = (await response.json()) as { audioUrl?: string; error?: string };
    if (!response.ok || !data.audioUrl) throw Error(data.error ?? "Could not play preview right now.");
    return data.audioUrl;
  };

  const audition = async (character?: Character) => {
    const id = character?.id ?? "current-line";
    stopPreview();
    if (playingId === id) return;
    const token = ++tokenRef.current;
    setPreviewingId(id);
    try {
      const url = await (character ? sampleUrl(character) : resolveLine(current));
      if (token !== tokenRef.current) return;
      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.preload = "auto";
      }
      const audio = audioRef.current;
      audio.src = url;
      audio.currentTime = 0;
      audio.onended = () => {
        if (token !== tokenRef.current) return;
        setPlayingId(null);
      };
      await audio.play();
      if (token !== tokenRef.current) return;
      setPreviewingId(null);
      setPlayingId(id);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setPreviewingId(null);
      setError({ id, message: err instanceof Error ? err.message : "Could not play this preview." });
    }
  };

  return (
    <div className="flex flex-col">
      {current && (
        <section aria-label="Performance" className="space-y-3 border-b border-border p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-story text-2xl">
              <AudioLines size={19} aria-hidden="true" /> Performance
            </h2>
            <div role="group" aria-label="Reading style" className="flex rounded-full border border-border bg-paper p-1">
              {["Original", "Expressive"].map((label) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={expressive === (label === "Expressive")}
                  className="min-h-9 rounded-full px-3 text-xs font-medium text-muted aria-pressed:bg-accent aria-pressed:text-accent-ink"
                  onClick={() => { stopPreview(); onChangeReading(label === "Expressive"); }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            {expressive ? "The cast varies its speed, pitch and volume with the scene. Choose a delivery to change just this line."
              : "Hear the original cast and timing. Your voice and pace choices still apply."}
          </p>
          <div className="space-y-2.5 rounded-xl border border-border bg-paper p-3.5">
            <p className="text-xs font-medium text-muted">{speakerName} · Line {currentIndex + 1}</p>
            <blockquote className="max-h-28 overflow-auto font-story text-lg leading-snug">{current.text}</blockquote>
            <div className="flex flex-wrap items-end justify-between gap-2">
              {expressive && (
                <label className="flex flex-col gap-1 text-xs text-muted">
                  Delivery for this line
                  <select
                    className="h-10 rounded-lg border border-border-strong bg-surface px-2 text-sm text-ink"
                    value={deliveryOverrides[current.id] ?? ""}
                    onChange={(event) => {
                      stopPreview();
                      onChangeDelivery(current.id, (event.target.value || undefined) as Delivery | undefined);
                    }}
                  >
                    <option value="">Auto · {current.direction}</option>
                    {DELIVERIES.map((cue) => (
                      <option key={cue} value={cue}>{cue[0].toUpperCase() + cue.slice(1)}</option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-accent px-3 text-xs font-medium text-accent-ink"
                onClick={() => void audition()}
                disabled={previewingId === "current-line"}
              >
                {playingId === "current-line" ? <Pause size={13} /> : <Play size={13} />}
                {playingId === "current-line" ? "Stop preview" : previewingId === "current-line" ? "Loading…" : "Preview line"}
              </button>
            </div>
            {error?.id === "current-line" && <p role="alert" className="text-xs text-danger">{error.message}</p>}
          </div>
        </section>
      )}
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-story text-[24px] leading-none text-ink">
            Character voices
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Choose a voice and adjust how fast each character speaks.
          </p>
        </div>
        {hasCustomizations ? (
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onResetAll();
            }}
            className="shrink-0 rounded-full border border-border-strong px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:text-ink cursor-pointer"
          >
            Reset
          </button>
        ) : null}
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {characters.map((character) => {
          const currentVoice =
            voiceOverrides[character.id] ?? cast[character.id];
          const currentPace = paceOverrides[character.id] ?? 1.0;
          const isLoading = previewingId === character.id;
          const isPlaying = playingId === character.id;

          return (
            <div
              key={character.id}
              className="space-y-3 rounded-[14px] border border-border bg-paper p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{character.name}</p>
                  <p className="truncate text-[11px] text-muted">{character.persona}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void audition(character)}
                  disabled={isLoading}
                  className={[
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50",
                    isPlaying
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-border-strong bg-surface text-ink hover:bg-paper-elevated",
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
              {error?.id === character.id && <p role="alert" className="text-xs text-danger">{error.message}</p>}

              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor={`voice-${character.id}`}
                    className="mb-1 block font-mono text-[10.5px] text-ink-muted"
                  >
                    Voice persona
                  </label>
                  <select
                    id={`voice-${character.id}`}
                    value={currentVoice}
                    onChange={(e) => { stopPreview(); onChangeVoice(character.id, e.target.value); }}
                    className="h-9 w-full rounded-[10px] border border-border-strong bg-surface px-2.5 text-xs text-ink focus:border-brand focus:outline-none"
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
                      className="font-mono text-[10.5px] text-ink-muted"
                    >
                      Speaking pace
                    </label>
                    <span className="font-mono text-[11px] font-medium text-ink tabular-nums">
                      {currentPace.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id={`pace-${character.id}`}
                    type="range"
                    min={0.85}
                    max={1.25}
                    step={0.05}
                    value={currentPace}
                    onChange={(e) => { stopPreview(); onChangePace(character.id, Number(e.target.value)); }}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-paper-elevated accent-accent"
                  />
                </div>
              </div>
            </div>
          );
        })}

        <p className="text-[11px] leading-relaxed text-ink-muted">
          Your settings are saved for this chapter on this device.
        </p>
      </div>
    </div>
  );
}
