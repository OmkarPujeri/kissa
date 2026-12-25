"use client";

import type { PlayerStatus } from "@/hooks/useAudioQueue";

interface PlayerDockProps {
  currentIndex: number;
  totalSegments: number;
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
      ? "Loading line…"
      : status === "playing"
        ? "Playing"
        : status === "ended"
          ? "Finished — tap to replay"
          : hasSavedResume
            ? `Resume from line ${currentIndex + 1}`
            : `Line ${currentIndex + 1} of ${totalSegments}`;

  return (
    <div className="fixed bottom-0 inset-x-0 bg-paper border-t border-border z-20">
      <div className="h-[2px] w-full bg-border" aria-hidden="true">
        <div
          className="h-full bg-leaf transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-[62ch] mx-auto px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
        {error ? (
          <p role="alert" className="text-sm text-danger font-medium">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous line"
              className="w-11 h-11 rounded-full border border-border flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isBusy ? "Pause story" : status === "ended" ? "Replay story" : "Play story"}
              className="w-12 h-12 rounded-full bg-leaf text-leaf-ink flex items-center justify-center hover:opacity-90 cursor-pointer shrink-0"
            >
              {status === "loading" ? (
                <span className="w-4 h-4 rounded-full border-2 border-leaf-ink border-t-transparent animate-spin" aria-hidden="true" />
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
              className="w-11 h-11 rounded-full border border-border flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="text-right min-w-0">
            <p className="text-sm font-medium text-ink truncate">{statusLabel}</p>
            <p className="text-xs text-muted hidden sm:block">Space to play or pause</p>
          </div>
        </div>
      </div>
    </div>
  );
}
