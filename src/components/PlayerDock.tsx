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
  askBusy: boolean;
  onSelectCharacter: (id: string) => void;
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
  characters,
  selectedCharacterId,
  askBusy,
  onSelectCharacter,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenAsk,
}: PlayerDockProps) {
  const isBusy = status === "playing" || status === "loading";
  const progressPct = totalSegments > 0 ? ((currentIndex + 1) / totalSegments) * 100 : 0;

  const activeChar = characters.find((c) => c.id === selectedCharacterId) ?? characters[0];

  const lineStatus =
    status === "loading"
      ? "Loading…"
      : status === "ended"
        ? "Finished"
        : hasSavedResume
          ? `Resume · ${currentIndex + 1}/${totalSegments}`
          : `Line ${currentIndex + 1} of ${totalSegments}`;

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
        {error ? (
          <p role="alert" aria-live="polite" className="text-xs sm:text-sm text-danger font-medium">
            {error}
          </p>
        ) : null}

        {/* Character chips + line count */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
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

        {/* Transport + Ask button */}
        <div className="flex items-center justify-between gap-3">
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

          <div className="flex-1 max-w-[240px]">
            <MicButton
              characterName={activeChar?.name ?? "character"}
              disabled={askBusy}
              onOpenAsk={onOpenAsk}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
