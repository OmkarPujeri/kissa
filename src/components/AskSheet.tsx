"use client";

import { useEffect, useId, useRef, useState } from "react";

export type AskPhase = "idle" | "listening" | "thinking" | "answering" | "error";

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
  characters: AskCharacterOption[];
  selectedCharacterId: string;
  question: string;
  answer: string;
  error: string | null;
  micDenied: boolean;
  contextMaxIdx: number | null;
  onSelectCharacter: (id: string) => void;
  onSubmitText: (text: string) => void;
  onReplayReply: () => void;
  onAskAgain: () => void;
  onClose: () => void;
}

export function AskSheet({
  open,
  phase,
  secondsLeft,
  characters,
  selectedCharacterId,
  question,
  answer,
  error,
  micDenied,
  contextMaxIdx,
  onSelectCharacter,
  onSubmitText,
  onReplayReply,
  onAskAgain,
  onClose,
}: AskSheetProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();

  const selectedCharacter =
    characters.find((c) => c.id === selectedCharacterId) ?? characters[0] ?? null;

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !micDenied) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, micDenied]);

  if (!open || !selectedCharacter) {
    return null;
  }

  const initial = selectedCharacter.name.trim().slice(0, 1).toUpperCase() || "?";
  const isThinking = phase === "thinking";
  const canSubmit = draft.trim().length > 0 && !isThinking;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isThinking) return;
    onSubmitText(trimmed);
    setDraft("");
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ink/25 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none"
      />

      <div
        className="relative z-10 w-full max-w-[54ch] max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-surface border border-border p-5 sm:p-6 flex flex-col gap-4 transition-transform duration-200 motion-reduce:transition-none"
        style={{
          boxShadow: "var(--shadow-card)",
          overscrollBehavior: "contain",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-accent-ink shrink-0"
              style={{ backgroundColor: selectedCharacter.colorVar }}
            >
              {initial}
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold text-ink leading-tight truncate">
                Ask {selectedCharacter.name}
              </h2>
              <p className="text-xs text-muted truncate">{selectedCharacter.persona}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full border border-border bg-paper text-muted hover:text-ink hover:bg-paper-elevated flex items-center justify-center shrink-0 transition-colors motion-reduce:transition-none cursor-pointer"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {characters.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose character">
            {characters.map((char) => {
              const isSelected = char.id === selectedCharacter.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectCharacter(char.id)}
                  aria-pressed={isSelected}
                  style={{
                    backgroundColor: isSelected ? char.washVar : undefined,
                    borderColor: isSelected ? char.colorVar : undefined,
                  }}
                  className={[
                    "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors motion-reduce:transition-none cursor-pointer min-h-[36px]",
                    isSelected
                      ? "text-ink"
                      : "bg-paper border-border text-muted hover:text-ink hover:bg-paper-elevated",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: char.colorVar }}
                  />
                  <span>{char.name}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {phase === "listening" ? (
          <div className="rounded-xl border border-border bg-paper px-4 py-4 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-brand animate-pulse motion-reduce:animate-none"
              />
              <span className="tabular-nums">Listening… {secondsLeft}s</span>
            </span>
            <span className="text-xs text-muted">Speak your question</span>
          </div>
        ) : null}

        {phase === "thinking" ? (
          <div className="flex flex-col gap-3">
            {question.trim() ? (
              <div className="rounded-xl border border-border bg-paper px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted mb-1">
                  You asked
                </p>
                <p className="text-sm text-ink leading-relaxed">{question}</p>
              </div>
            ) : null}

            <div className="rounded-xl border border-border bg-paper px-4 py-4 flex items-center gap-3">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none"
                  style={{ backgroundColor: selectedCharacter.colorVar, animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none"
                  style={{ backgroundColor: selectedCharacter.colorVar, animationDelay: "180ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none"
                  style={{ backgroundColor: selectedCharacter.colorVar, animationDelay: "360ms" }}
                />
              </span>
              <span className="text-sm font-medium text-ink">
                {selectedCharacter.name} is thinking…
              </span>
            </div>
          </div>
        ) : null}

        {phase === "answering" ? (
          <div className="flex flex-col gap-3">
            {question.trim() ? (
              <div className="rounded-xl border border-border bg-paper px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted mb-1">
                  You asked
                </p>
                <p className="text-sm text-ink leading-relaxed">{question}</p>
              </div>
            ) : null}

            <div
              className="rounded-xl border border-border-strong px-4 py-4 flex flex-col gap-3"
              style={{ backgroundColor: selectedCharacter.washVar || "var(--narrator-wash)" }}
            >
              <p className="font-story text-[19px] leading-[1.65] text-ink">{answer}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onReplayReply}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper-elevated transition-colors motion-reduce:transition-none cursor-pointer min-h-[34px]"
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                    <span>Replay reply</span>
                  </button>

                  {!micDenied ? (
                    <button
                      type="button"
                      onClick={onAskAgain}
                      className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-ink hover:bg-paper-elevated transition-colors motion-reduce:transition-none cursor-pointer min-h-[34px]"
                    >
                      Ask again
                    </button>
                  ) : null}
                </div>

                {contextMaxIdx !== null ? (
                  <p className="text-[11px] text-muted tabular-nums">
                    Context capped at line {contextMaxIdx + 1} (no spoilers)
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {phase === "error" && error ? (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-paper px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <p className="text-sm text-danger font-medium">{error}</p>
            <button
              type="button"
              onClick={onAskAgain}
              className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper-elevated transition-colors motion-reduce:transition-none cursor-pointer min-h-[34px]"
            >
              Try again
            </button>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
          {micDenied ? (
            <p className="text-xs text-muted">
              Microphone access is off. Type your question below.
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Or type a question…"
              aria-label="Ask a question"
              className="flex-1 min-w-0 h-11 rounded-xl border border-border-strong bg-paper px-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={!canSubmit}
              className="h-11 px-4 rounded-xl border border-border-strong bg-paper text-sm font-semibold text-ink hover:bg-paper-elevated disabled:opacity-40 transition-colors motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              Ask
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors motion-reduce:transition-none cursor-pointer"
        >
          Continue story
        </button>
      </div>
    </div>
  );
}
