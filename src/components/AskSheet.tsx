"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { MicButton } from "@/components/MicButton";

export type AskPhase = "idle" | "starting" | "recording" | "thinking" | "answering" | "error";

export interface AskCharacterOption {
  id: string;
  name: string;
  persona: string;
  colorVar: string;
  washVar: string;
  textVar?: string;
}

interface AskSheetProps {
  phase: AskPhase;
  secondsLeft: number;
  currentLineNumber: number;
  totalLines: number;
  characters: AskCharacterOption[];
  selectedCharacterId: string;
  question: string;
  answer: string;
  error: string | null;
  micDenied: boolean;
  micError: string | null;
  contextMaxIdx: number | null;
  focusTrigger?: number;
  onSelectCharacter: (id: string) => void;
  onStartRecording: () => void;
  onStopAndSendRecording: () => void;
  onCancelRecording: () => void;
  onSubmitText: (text: string) => void;
  onReplayReply: () => void;
  onAskAgain: () => void;
}

export function AskSheet({
  phase,
  secondsLeft,
  currentLineNumber,
  totalLines,
  characters,
  selectedCharacterId,
  question,
  answer,
  error,
  micDenied,
  micError,
  contextMaxIdx,
  focusTrigger = 0,
  onSelectCharacter,
  onStartRecording,
  onStopAndSendRecording,
  onCancelRecording,
  onSubmitText,
  onReplayReply,
  onAskAgain,
}: AskSheetProps) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState("");

  const active = characters.find((c) => c.id === selectedCharacterId) ?? characters[0];
  const isBusy = phase === "thinking" || phase === "starting";
  const canType = phase === "idle" || phase === "answering" || phase === "error";

  useEffect(() => {
    if (micDenied && phase === "idle") inputRef.current?.focus();
  }, [micDenied, phase]);

  useEffect(() => {
    if (focusTrigger > 0) {
      inputRef.current?.focus();
    }
  }, [focusTrigger]);

  if (!active) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isBusy) return;
    setDraft("");
    onSubmitText(cleaned);
  };

  const shownLineCap = contextMaxIdx !== null ? contextMaxIdx + 1 : currentLineNumber;
  const safeTotal = Math.max(1, totalLines);
  const clampedLine = Math.min(safeTotal, Math.max(1, currentLineNumber));
  const currentRangeLabel = clampedLine === 1 ? "line 1" : `lines 1–${clampedLine}`;
  const shownRangeLabel = shownLineCap === 1 ? "Line 1" : `Lines 1–${shownLineCap}`;

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <h2 id={titleId} className="font-story text-[26px] leading-none text-ink">
          Ask {active.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You’re on line {currentLineNumber} of {safeTotal}. Replies draw only on {currentRangeLabel}.
        </p>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {characters.length > 1 ? (
          <div>
            <p className="mb-2 font-mono text-[11px] text-ink-muted">Choose a character</p>
            <div className="flex flex-wrap gap-1.5">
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
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50",
                      selected
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-border bg-paper text-ink hover:border-border-strong",
                    ].join(" ")}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: selected ? "var(--accent-ink)" : c.colorVar }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {phase === "idle" ? (
          <div className="space-y-3">
            {micError ? (
              <p role="alert" aria-live="polite" className="text-xs font-medium text-danger">
                {micError}
              </p>
            ) : null}
            {!micDenied ? (
              <MicButton
                characterName={active.name}
                label="Start speaking"
                onOpenAsk={onStartRecording}
                className="h-11 rounded-full"
              />
            ) : (
              <p className="rounded-[10px] border border-border bg-surface px-3 py-2 text-xs text-muted">
                Mic is off. Type your question instead.
              </p>
            )}
          </div>
        ) : null}

        {phase === "starting" ? (
          <div className="rounded-[14px] border border-border bg-paper p-4 text-center" aria-live="polite">
            <p className="text-sm font-semibold text-ink">Opening microphone...</p>
            <p className="mt-1 text-xs text-muted">Allow microphone access if your browser asks.</p>
          </div>
        ) : null}

        {phase === "recording" ? (
          <div className="space-y-4 rounded-[14px] border border-brand bg-paper p-4" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand" aria-hidden="true" />
                Recording your question
              </span>
              <span className="font-mono text-xs font-medium text-muted tabular-nums">
                {secondsLeft}s left
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Speak in Hindi, Hinglish, English, or Marathi. Tap Stop and send when you finish.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onStopAndSendRecording}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-accent text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
                Stop and send
              </button>
              <button
                type="button"
                onClick={onCancelRecording}
                className="inline-flex h-11 items-center rounded-full border border-border-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {phase === "thinking" ? (
          <div className="space-y-2 rounded-[14px] border border-border bg-paper p-4" aria-live="polite">
            {question ? (
              <>
                <p className="font-mono text-[10.5px] text-ink-muted">You asked</p>
                <p className="text-sm text-ink">{question}</p>
              </>
            ) : (
              <p className="text-xs text-muted">Transcribing your voice...</p>
            )}
            <p className="flex items-center gap-2 pt-1 text-sm font-medium text-ink">
              <span
                className="h-2 w-2 animate-pulse rounded-full"
                style={{ backgroundColor: active.colorVar }}
                aria-hidden="true"
              />
              {active.name} is thinking...
            </p>
          </div>
        ) : null}

        {phase === "answering" ? (
          <div className="space-y-3" aria-live="polite">
            {question ? (
              <div className="rounded-[12px] border border-border bg-paper px-3.5 py-2.5">
                <p className="mb-1 font-mono text-[10.5px] text-ink-muted">You asked</p>
                <p className="text-sm text-ink">{question}</p>
              </div>
            ) : null}
            <div className="rounded-[14px] p-4" style={{ backgroundColor: active.washVar }}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className="font-mono text-[11px] font-medium"
                  style={{ color: active.textVar ?? active.colorVar }}
                >
                  {active.name} replies
                </span>
                <span className="font-mono text-[10.5px] text-muted tabular-nums">{shownRangeLabel}</span>
              </div>
              <p className="font-typewriter text-[15.5px] leading-[1.72] text-ink">{answer}</p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onReplayReply}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                  Replay reply
                </button>
                <button
                  type="button"
                  onClick={onAskAgain}
                  className="inline-flex h-9 items-center rounded-full border border-border bg-surface/70 px-3.5 text-xs font-medium text-muted transition-colors hover:text-ink cursor-pointer"
                >
                  Ask another
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {phase === "error" && error ? (
          <div
            role="alert"
            aria-live="polite"
            className="space-y-3 rounded-[14px] border border-danger/30 bg-paper p-4"
          >
            <p className="text-sm font-medium text-danger">{error}</p>
            <button
              type="button"
              onClick={onAskAgain}
              className="inline-flex h-9 items-center rounded-full border border-border-strong bg-surface px-4 text-xs font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : null}

        {canType ? (
          <form onSubmit={handleSubmit} className="space-y-2 border-t border-border pt-4">
            <label htmlFor={`${titleId}-input`} className="block text-xs font-medium text-muted">
              {micDenied
                ? `Type your question for ${active.name}`
                : `Or type a question for ${active.name}`}
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id={`${titleId}-input`}
                type="text"
                autoComplete="off"
                maxLength={500}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Ask ${active.name} something...`}
                className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-paper px-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex h-11 shrink-0 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                Send
              </button>
            </div>
          </form>
        ) : null}

        <p className="text-[11px] text-ink-muted">Voice questions are sent to Sarvam for transcription.</p>
      </div>
    </div>
  );
}
