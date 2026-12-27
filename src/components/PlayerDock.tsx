"use client";

import { LoaderCircle, MessageCircle, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import type { PlayerStatus } from "@/hooks/useAudioQueue";

interface PlayerDockProps {
  currentIndex: number;
  totalSegments: number;
  lineProgress: number;
  status: PlayerStatus;
  error: string | null;
  originalRecording?: { resetsCast: boolean; play: () => void };
  currentSpeakerName: string;
  playbackRate: number;
  disabled: boolean;
  onChangePlaybackRate: (rate: number) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onAsk: () => void;
  onRecall?: () => void;
}

export function PlayerDock({
  currentIndex,
  totalSegments,
  lineProgress,
  status,
  error,
  originalRecording,
  currentSpeakerName,
  disabled,
  playbackRate,
  onChangePlaybackRate,
  onTogglePlay,
  onPrev,
  onNext,
  onAsk,
  onRecall,
}: PlayerDockProps) {
  const playing = status === "playing" || status === "loading";
  const ended = status === "ended";
  const progress =
    (currentIndex + (status === "idle" ? 0 : lineProgress / 100)) / Math.max(1, totalSegments);
  return (
    <div className="player-dock">
      <div className="h-[3px] bg-paper-elevated">
        <div className="h-full bg-accent transition-[width]" style={{ width: progress * 100 + "%" }} />
      </div>
      {ended && onRecall && (
        <div className="flex items-center justify-center gap-4 bg-paper-elevated px-4 py-1 text-sm">
          <span>What do you remember?</span>
          <button className="tool-button underline underline-offset-4" onClick={onRecall}>
            Start recall
          </button>
        </div>
      )}
      {error && (
        <div className="mx-auto max-w-xl px-4 pt-2 text-center text-sm">
          <p role="alert" className="text-danger">{error}</p>
          {originalRecording && (
            <button
              type="button"
              className="min-h-10 font-medium underline underline-offset-4"
              disabled={disabled}
              onClick={originalRecording.play}
            >
              {originalRecording.resetsCast ? "Reset voices and pace, then play original" : "Play original"}
            </button>
          )}
        </div>
      )}
      <div className="player-row">
        <div className="player-meta">
          <strong className="truncate font-medium">{currentSpeakerName}</strong>
          <span className="text-xs text-muted">
            {ended ? "Chapter finished" : "Line " + (currentIndex + 1) + " of " + totalSegments}
          </span>
        </div>
        <div className="flex items-center justify-center gap-1 sm:gap-3">
          <button
            className="tool-button"
            disabled={disabled || currentIndex === 0}
            onClick={onPrev}
            aria-label="Previous line"
          >
            <SkipBack size={18} fill="currentColor" />
          </button>
          <button
            className="ink-button w-[50px] !px-0 disabled:opacity-50"
            disabled={disabled}
            onClick={onTogglePlay}
            aria-label={playing ? "Pause story" : ended ? "Replay story" : "Play story"}
          >
            {status === "loading" ? (
              <LoaderCircle className="animate-spin" size={20} />
            ) : ended ? (
              <RotateCcw size={19} />
            ) : playing ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" />
            )}
          </button>
          <button
            className="tool-button"
            disabled={disabled || currentIndex >= totalSegments - 1}
            onClick={onNext}
            aria-label="Next line"
          >
            <SkipForward size={18} fill="currentColor" />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2 sm:gap-4">
          <select
            className="min-h-11 bg-paper text-sm"
            aria-label="Playback speed"
            value={playbackRate}
            onChange={(e) => onChangePlaybackRate(Number(e.target.value))}
          >
            {[0.8, 1, 1.25, 1.5, 2].map((speed) => (
              <option value={speed} key={speed}>
                {speed}×
              </option>
            ))}
          </select>
          <button
            className="flex h-11 items-center gap-2 rounded-full border border-border-strong px-3 text-sm font-medium hover:bg-paper-elevated sm:px-5"
            disabled={disabled}
            onClick={onAsk}
          >
            <MessageCircle size={17} />
            Ask<span className="hidden sm:inline">a character</span>
          </button>
        </div>
      </div>
    </div>
  );
}
