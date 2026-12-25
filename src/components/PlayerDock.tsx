"use client";

import { MicButton } from "@/components/MicButton";
import type { PlayerStatus } from "@/hooks/useAudioQueue";

const SPEEDS = [0.8, 1, 1.25, 1.5];

interface PlayerDockProps {
  currentIndex: number;
  totalSegments: number;
  status: PlayerStatus;
  error: string | null;
  hasSavedResume: boolean;
  currentSpeakerName: string;
  askCharacterName: string;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  askBusy: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenAsk: () => void;
}

export function PlayerDock({
  currentIndex,
  totalSegments,
  status,
  error,
  hasSavedResume,
  currentSpeakerName,
  askCharacterName,
  playbackRate,
  onChangePlaybackRate,
  askBusy,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenAsk,
}: PlayerDockProps) {
  const isPlaying = status === "playing" || status === "loading";
  const progressPct = totalSegments > 0 ? ((currentIndex + 1) / totalSegments) * 100 : 0;

  const lineStatus =
    status === "loading"
      ? "Loading audio..."
      : status === "ended"
        ? "Finished chapter"
        : hasSavedResume
          ? `Resume at line ${currentIndex + 1} of ${totalSegments}`
          : `Line ${currentIndex + 1} of ${totalSegments}`;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-strong bg-dock/95 text-dock-ink backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-dock)" }}
    >
      <div className="h-[3px] w-full bg-white/10" aria-hidden="true">
        <div
          className="h-full bg-accent transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-8">
        {error ? (
          <p role="alert" aria-live="polite" className="mb-2 text-xs font-medium text-danger sm:text-sm">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous line"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-strong text-dock-ink transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause story" : status === "ended" ? "Replay story" : "Play story"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
            >
              {status === "loading" ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-ink border-t-transparent" aria-hidden="true" />
              ) : isPlaying ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[1px]">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={currentIndex >= totalSegments - 1}
              aria-label="Next line"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-strong text-dock-ink transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="min-w-0 flex-1 basis-[140px]">
            <p className="truncate text-sm font-semibold text-dock-ink">
              Speaking: {currentSpeakerName}
            </p>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              {lineStatus}
            </p>
          </div>

          <div className="flex w-full shrink-0 items-center justify-between gap-1 sm:w-auto" role="group" aria-label="Playback speed">
            {SPEEDS.map((rate) => {
              const active = playbackRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangePlaybackRate(rate)}
                  className={[
                    "h-8 rounded-full px-2.5 font-mono text-[11px] font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-paper font-semibold"
                      : "text-muted hover:bg-white/10 hover:text-ink",
                  ].join(" ")}
                >
                  {rate}x
                </button>
              );
            })}
          </div>

          <MicButton
            characterName={askCharacterName}
            disabled={askBusy}
            onOpenAsk={onOpenAsk}
            label={`Ask ${askCharacterName}`}
            fullWidth={false}
            className="h-10 min-h-[40px] w-full shrink-0 rounded-full px-4 sm:w-auto"
          />
        </div>
      </div>
    </div>
  );
}
