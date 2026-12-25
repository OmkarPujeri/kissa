"use client";

import type { PlayerStatus } from "@/hooks/useAudioQueue";

interface PlayerDockProps {
  currentIndex: number;
  totalSegments: number;
  currentSpeakerName: string;
  currentSpeakerColor: string;
  status: PlayerStatus;
  error: string | null;
  hasSavedResume: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function PlayerDock({
  currentIndex,
  totalSegments,
  currentSpeakerName,
  currentSpeakerColor,
  status,
  error,
  hasSavedResume,
  onTogglePlay,
  onPrev,
  onNext,
}: PlayerDockProps) {
  const isBusy = status === "playing" || status === "loading";
  const progressPct = totalSegments > 0 ? ((currentIndex + 1) / totalSegments) * 100 : 0;

  const statusLabel =
    status === "loading"
      ? "Loading audio…"
      : status === "playing"
        ? `Speaking: ${currentSpeakerName}`
        : status === "ended"
          ? "Finished. Tap play to listen again."
          : hasSavedResume
            ? `Resume at line ${currentIndex + 1}`
            : `Ready: ${currentSpeakerName}`;

  return (
    <div
      className="fixed bottom-0 inset-x-0 bg-surface border-t border-border z-20"
      style={{ boxShadow: "var(--shadow-dock)" }}
    >
      <div className="h-[2px] w-full bg-paper-elevated" aria-hidden="true">
        <div
          className="h-full bg-brand transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-[66ch] mx-auto px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
        {error ? (
          <p role="alert" aria-live="polite" className="text-sm text-danger font-medium">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous line"
              className="w-11 h-11 rounded-full border border-border bg-paper flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isBusy ? "Pause story" : status === "ended" ? "Replay story" : "Play story"}
              className="w-12 h-12 rounded-full bg-accent text-accent-ink flex items-center justify-center hover:bg-accent-hover transition-colors cursor-pointer"
            >
              {status === "loading" ? (
                <span className="w-4 h-4 rounded-full border-2 border-accent-ink border-t-transparent animate-spin" aria-hidden="true" />
              ) : isBusy ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[1px]">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={currentIndex >= totalSegments - 1}
              aria-label="Next line"
              className="w-11 h-11 rounded-full border border-border bg-paper flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="min-w-0 text-right">
            <p className="text-sm font-semibold text-ink inline-flex items-center justify-end gap-2 max-w-full">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: currentSpeakerColor }}
              />
              <span className="truncate">{statusLabel}</span>
            </p>
            <p className="text-xs text-muted tabular-nums">
              Line {currentIndex + 1} of {totalSegments}
              <span className="hidden sm:inline"> · Space to play or pause</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
