"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

export type AskPhase = "idle" | "starting" | "recording" | "thinking" | "answering" | "error";

export interface AskCharacterOption {
  id: string;
  name: string;
  persona: string;
  colorVar: string;
  washVar: string;
}

interface AskSheetProps {
  open: boolean;
  phase: AskPhase;
  secondsLeft: number;
  currentLineNumber: number;
  characters: AskCharacterOption[];
  selectedCharacterId: string;
  question: string;
  answer: string;
  error: string | null;
  micDenied: boolean;
  micError: string | null;
  contextMaxIdx: number | null;
  onSelectCharacter: (id: string) => void;
  onStartRecording: () => void;
  onStopAndSendRecording: () => void;
  onCancelRecording: () => void;
  onSubmitText: (text: string) => void;
  onReplayReply: () => void;
  onAskAgain: () => void;
  onClose: () => void;
}

export function AskSheet({
  open,
  phase,
  secondsLeft,
  currentLineNumber,
  characters,
  selectedCharacterId,
  question,
  answer,
  error,
  micDenied,
  micError,
  contextMaxIdx,
  onSelectCharacter,
  onStartRecording,
  onStopAndSendRecording,
  onCancelRecording,
  onSubmitText,
  onReplayReply,
  onAskAgain,
  onClose,
}: AskSheetProps) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState("");

  const active =
    characters.find((c) => c.id === selectedCharacterId) ?? characters[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && micDenied && phase === "idle") {
      inputRef.current?.focus();
    }
  }, [open, micDenied, phase]);

  if (!open || !active) return null;

  const isBusy = phase === "thinking" || phase === "starting";
  const canType = phase === "idle" || phase === "answering" || phase === "error";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isBusy) return;
    setDraft("");
    onSubmitText(cleaned);
  };

  const shownLineCap = contextMaxIdx !== null ? contextMaxIdx + 1 : currentLineNumber;
  const currentRangeLabel = currentLineNumber === 1 ? "line 1" : `lines 1 to ${currentLineNumber}`;
  const shownRangeLabel = shownLineCap === 1 ? "Line 1 only" : `Lines 1 to ${shownLineCap} only`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-ink/30 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] bg-surface border border-border overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          boxShadow: "var(--shadow-card)",
          overscrollBehavior: "contain",
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-border flex items-center justify-between gap-3"
          style={{ backgroundColor: active.washVar }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-full text-white font-story text-[18px] inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: active.colorVar }}
              aria-hidden="true"
            >
              {active.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="font-story text-[22px] leading-tight text-ink truncate">
                Ask {active.name}
              </h2>
              <p className="text-xs text-muted truncate">{active.persona}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full border border-border bg-surface/90 text-ink inline-flex items-center justify-center hover:bg-surface transition-colors cursor-pointer shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Character switcher */}
          {characters.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted mr-1">Character:</span>
              {characters.map((c) => {
                const selected = c.id === active.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={phase === "recording" || isBusy}
                    onClick={() => onSelectCharacter(c.id)}
                    aria-pressed={selected}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50",
                      selected
                        ? "bg-accent text-accent-ink border-accent"
                        : "bg-surface text-ink border-border hover:bg-paper-elevated",
                    ].join(" ")}
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: selected ? "#FFFFFF" : c.colorVar }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Idle state: explicit choice between speaking or typing */}
          {phase === "idle" ? (
            <div className="rounded-2xl border border-border bg-paper/70 p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Story is paused at line {currentLineNumber}.
                </p>
                <p className="text-xs text-muted leading-relaxed">
                  {active.name} only knows {currentRangeLabel}, so nothing ahead can be spoiled.
                  Tap below to speak, or type a question.
                </p>
              </div>

              {micError ? (
                <p role="alert" aria-live="polite" className="text-xs text-danger font-medium">
                  {micError}
                </p>
              ) : null}

              {!micDenied ? (
                <button
                  type="button"
                  onClick={onStartRecording}
                  className="w-full h-12 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" x2="12" y1="19" y2="22" />
                  </svg>
                  Start speaking
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Starting mic permission */}
          {phase === "starting" ? (
            <div className="rounded-2xl border border-border bg-paper/70 p-5 text-center space-y-2" aria-live="polite">
              <p className="text-sm font-semibold text-ink">Opening microphone…</p>
              <p className="text-xs text-muted">Allow microphone access if your browser asks.</p>
            </div>
          ) : null}

          {/* Recording state: crystal clear Stop & Send + Cancel */}
          {phase === "recording" ? (
            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: "var(--paper)", borderColor: "var(--brand)" }}
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand animate-pulse" aria-hidden="true" />
                  Recording your question
                </span>
                <span className="text-xs font-semibold text-muted tabular-nums">
                  {secondsLeft}s left
                </span>
              </div>

              <p className="text-xs text-muted">
                Speak in Hindi, Hinglish, or English. Tap <strong>Stop and send</strong> when you finish.
              </p>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onStopAndSendRecording}
                  className="flex-1 h-12 rounded-full bg-brand text-white hover:bg-brand-hover text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                  Stop and send
                </button>
                <button
                  type="button"
                  onClick={onCancelRecording}
                  className="h-12 px-4 rounded-full border border-border-strong bg-surface text-sm font-medium text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          {/* Thinking state */}
          {phase === "thinking" ? (
            <div className="rounded-2xl border border-border bg-paper/70 p-5 space-y-3" aria-live="polite">
              {question ? (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    You asked
                  </p>
                  <p className="text-sm text-ink">{question}</p>
                </div>
              ) : (
                <p className="text-xs text-muted">Transcribing your voice…</p>
              )}
              <div className="flex items-center gap-2 text-sm font-semibold text-ink pt-1">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: active.colorVar }}
                  aria-hidden="true"
                />
                {active.name} is thinking…
              </div>
            </div>
          ) : null}

          {/* Answering state */}
          {phase === "answering" ? (
            <div className="space-y-3" aria-live="polite">
              {question ? (
                <div className="rounded-xl border border-border bg-paper/70 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted mb-0.5">
                    You asked
                  </p>
                  <p className="text-sm text-ink">{question}</p>
                </div>
              ) : null}

              <div
                className="rounded-2xl border border-border-strong p-4 space-y-3"
                style={{ backgroundColor: active.washVar }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-semibold uppercase tracking-[0.06em]"
                    style={{ color: active.colorVar }}
                  >
                    {active.name} replies
                  </span>
                  <span className="text-[11px] text-muted tabular-nums">
                    {shownRangeLabel}
                  </span>
                </div>

                <p className="font-story text-[19px] leading-[1.65] text-ink">
                  {answer}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onReplayReply}
                    className="h-9 px-3.5 rounded-full bg-surface border border-border-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-paper-elevated transition-colors cursor-pointer"
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                    Replay reply
                  </button>
                  <button
                    type="button"
                    onClick={onAskAgain}
                    className="h-9 px-3.5 rounded-full bg-transparent border border-border text-xs font-medium text-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                  >
                    Ask another
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Error state */}
          {phase === "error" && error ? (
            <div role="alert" aria-live="polite" className="rounded-2xl border border-danger/30 bg-paper p-4 space-y-3">
              <p className="text-sm font-medium text-danger">{error}</p>
              <button
                type="button"
                onClick={onAskAgain}
                className="h-9 px-4 rounded-full border border-border-strong bg-surface text-xs font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : null}

          {/* Typed question input (always available when idle, answering, or error) */}
          {canType ? (
            <form onSubmit={handleSubmit} className="space-y-2 pt-1 border-t border-border">
              <label htmlFor={`${titleId}-input`} className="block text-xs font-medium text-muted">
                {micDenied ? `Type your question for ${active.name}` : `Or type a question for ${active.name}`}
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  id={`${titleId}-input`}
                  type="text"
                  autoComplete="off"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Ask ${active.name} something…`}
                  className="flex-1 min-w-0 h-11 px-4 rounded-full border border-border-strong bg-paper text-sm text-ink placeholder:text-muted/80"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="h-11 px-5 rounded-full bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  Send
                </button>
              </div>
            </form>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-border bg-paper/60 flex items-center justify-between gap-3">
          <p className="text-xs text-muted truncate">
            Mic audio is never saved.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-full border border-border-strong bg-surface text-sm font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer shrink-0"
          >
            Resume story
          </button>
        </div>
      </div>
    </div>
  );
}
