"use client";

import { MicButton } from "@/components/MicButton";
import type { PlayerStatus } from "@/hooks/useAudioQueue";

export interface DockCharacterChip {
  id: string;
  name: string;
  colorVar: string;
}

interface PlayerDockProps {
  currentIndex: number;
  totalSegments: number;
  status: PlayerStatus;
  error: string | null;
  hasSavedResume: boolean;
  characters: DockCharacterChip[];
  selectedCharacterId: string;
  isRecording: boolean;
  secondsLeft: number;
  micDenied: boolean;
  micError: string | null;
  askBusy: boolean;
  onSelectCharacter: (id: string) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onMicPressStart: () => void;
  onMicPressEnd: () => void;
  onOpenType: () => void;
}

export function PlayerDock({
  currentIndex,
  totalSegments,
  status,
  error,
  hasSavedResume,
  characters,
  selectedCharacterId,
  isRecording,
  secondsLeft,
  micDenied,
  micError,
  askBusy,
  onSelectCharacter,
  onTogglePlay,
  onPrev,
  onNext,
  onMicPressStart,
  onMicPressEnd,
  onOpenType,
}: PlayerDockProps) {
  const isBusy = status === "playing" || status === "loading";
  const progressPct = totalSegments > 0 ? ((currentIndex + 1) / totalSegments) * 100 : 0;

  const alertMsg = error ?? micError;

  const lineStatus =
    status === "loading"
      ? "Loading…"
      : status === "ended"
        ? "Finished"
        : hasSavedResume
          ? `Resume · ${currentIndex + 1}/${totalSegments}`
          : `${currentIndex + 1} / ${totalSegments}`;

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

      <div className="max-w-[66ch] mx-auto px-4 sm:px-6 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
        {alertMsg ? (
          <p role="alert" aria-live="polite" className="text-xs sm:text-sm text-danger font-medium">
            {alertMsg}
          </p>
        ) : null}

        {/* Small character selector chips above the mic */}
        {characters.length > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted mr-0.5 shrink-0">
                Ask
              </span>
              {characters.map((c) => {
                const selected = c.id === selectedCharacterId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCharacter(c.id)}
                    aria-pressed={selected}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 h-7 text-xs font-medium border transition-colors cursor-pointer shrink-0",
                      selected
                        ? "bg-paper-elevated border-border-strong text-ink"
                        : "bg-transparent border-border text-muted hover:text-ink",
                    ].join(" ")}
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: c.colorVar }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-muted tabular-nums shrink-0">
              {lineStatus}
            </span>
          </div>
        ) : null}

        {/* Controls row */}
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous line"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-border bg-paper flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isBusy ? "Pause story" : status === "ended" ? "Replay story" : "Play story"}
              className="w-11 h-11 rounded-full border border-border-strong bg-surface text-ink flex items-center justify-center hover:bg-paper-elevated transition-colors cursor-pointer"
            >
              {status === "loading" ? (
                <span className="w-4 h-4 rounded-full border-2 border-ink border-t-transparent animate-spin" aria-hidden="true" />
              ) : isBusy ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[1px]">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={currentIndex >= totalSegments - 1}
              aria-label="Next line"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-border bg-paper flex items-center justify-center text-ink disabled:opacity-35 hover:bg-paper-elevated transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
            <div className="flex-1 max-w-[210px]">
              <MicButton
                isRecording={isRecording}
                secondsLeft={secondsLeft}
                disabled={askBusy}
                micDenied={micDenied}
                onPressStart={onMicPressStart}
                onPressEnd={onMicPressEnd}
                onOpenType={onOpenType}
              />
            </div>

            <button
              type="button"
              onClick={onOpenType}
              aria-label="Type a question instead"
              title="Type a question"
              className="w-11 h-11 rounded-full border border-border bg-paper flex items-center justify-center text-muted hover:text-ink hover:bg-paper-elevated transition-colors cursor-pointer shrink-0"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="6" y1="9" x2="6.01" y2="9" />
                <line x1="10" y1="9" x2="10.01" y2="9" />
                <line x1="14" y1="9" x2="14.01" y2="9" />
                <line x1="18" y1="9" x2="18.01" y2="9" />
                <line x1="7" y1="15" x2="17" y2="15" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
