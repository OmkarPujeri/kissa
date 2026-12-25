"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";

export interface MicButtonProps {
  isRecording: boolean;
  secondsLeft: number;
  disabled?: boolean;
  micDenied?: boolean;
  onPressStart: () => void;
  onPressEnd: () => void;
  onOpenType: () => void;
}

export function MicButton({
  isRecording,
  secondsLeft,
  disabled = false,
  micDenied = false,
  onPressStart,
  onPressEnd,
  onOpenType,
}: MicButtonProps) {
  const pressedRef = useRef(false);

  if (micDenied) {
    return (
      <button
        type="button"
        onClick={onOpenType}
        disabled={disabled}
        className="min-h-[44px] px-5 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>Type a question</span>
      </button>
    );
  }

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (pressedRef.current) return;
    pressedRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture may not be available in all environments.
    }
    onPressStart();
  };

  const endPress = () => {
    if (!pressedRef.current) return;
    pressedRef.current = false;
    onPressEnd();
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
    endPress();
  };

  const handlePointerCancel = () => {
    endPress();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || e.repeat) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!pressedRef.current) {
        pressedRef.current = true;
        onPressStart();
      }
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      endPress();
    }
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={isRecording}
      aria-label={isRecording ? `Listening, ${secondsLeft} seconds left` : "Hold to ask"}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onContextMenu={(e) => e.preventDefault()}
      className={`min-h-[44px] px-5 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors touch-none select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        isRecording
          ? "bg-brand text-white"
          : "bg-accent text-accent-ink hover:bg-accent-hover"
      }`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={isRecording ? "animate-pulse" : undefined}
      >
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
      {isRecording ? (
        <span className="tabular-nums">Listening… {secondsLeft}s</span>
      ) : (
        <span>Hold to ask</span>
      )}
    </button>
  );
}
