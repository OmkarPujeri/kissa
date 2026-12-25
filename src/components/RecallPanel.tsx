"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { MemoryCard, type MemoryCardData } from "@/components/MemoryCard";
import { useRecorder } from "@/hooks/useRecorder";

export interface RecallQuestionItem {
  id: string;
  position: number;
  question: string;
}

export interface RecallPanelProps {
  open: boolean;
  storyId: string;
  storyTitle: string;
  language: "hi-IN" | "en-IN";
  questions: RecallQuestionItem[];
  onComplete: (card: MemoryCardData) => void;
  onClose: () => void;
}

type RecallPhase =
  | "idle"
  | "starting"
  | "recording"
  | "grading"
  | "feedback"
  | "error"
  | "complete";

interface RecallApiResponse {
  answerText?: string;
  remembered?: string[];
  missed?: string[];
  reply?: string;
  audioBase64?: string;
  mimeType?: string;
  error?: string;
}

interface GradedAnswer {
  questionId: string;
  answerText: string;
  remembered: string[];
  missed: string[];
  reply: string;
  hasAudio: boolean;
}

function mergeUniquePoints(lists: string[][]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const list of lists) {
    for (const raw of list) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(cleaned);
    }
  }
  return merged;
}

export function RecallPanel(props: RecallPanelProps) {
  if (!props.open) return null;
  return <RecallDialog {...props} />;
}

function RecallDialog({
  storyId,
  storyTitle,
  language,
  questions,
  onComplete,
  onClose,
}: RecallPanelProps) {
  const titleId = useId();
  const inputId = useId();
  const recorder = useRecorder();

  const orderedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.position - b.position),
    [questions],
  );

  const [questionIndex, setQuestionIndex] = useState(0);
  const [phase, setPhase] = useState<RecallPhase>("idle");
  const [draft, setDraft] = useState("");
  const [gradedList, setGradedList] = useState<GradedAnswer[]>([]);
  const [currentFeedback, setCurrentFeedback] = useState<GradedAnswer | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedCard, setCompletedCard] = useState<MemoryCardData | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioSrcRef = useRef<string | null>(null);
  const requestTokenRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentQuestion = orderedQuestions[questionIndex];
  const totalQuestions = orderedQuestions.length;
  const isLastQuestion = questionIndex >= totalQuestions - 1;

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    requestTokenRef.current += 1;
    stopAudio();
    recorder.cancel();
    onClose();
  }, [onClose, recorder, stopAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  useEffect(() => {
    if (recorder.micDenied && phase === "idle") {
      inputRef.current?.focus();
    }
  }, [phase, recorder.micDenied]);

  useEffect(() => {
    const audioElRef = audioRef;
    const tokenRef = requestTokenRef;
    return () => {
      tokenRef.current += 1;
      audioElRef.current?.pause();
    };
  }, []);

  const submitAnswer = useCallback(
    async (input: { audio?: Blob; text?: string }) => {
      if (!currentQuestion) return;
      const token = ++requestTokenRef.current;
      stopAudio();
      audioSrcRef.current = null;
      setPhase("grading");
      setErrorMessage(null);

      const form = new FormData();
      form.append("questionId", currentQuestion.id);
      if (input.audio) {
        const ext = input.audio.type.includes("mp4") ? "mp4" : "webm";
        form.append("audio", input.audio, `recall.${ext}`);
      } else if (input.text) {
        form.append("text", input.text);
      }

      try {
        const res = await fetch("/api/recall", { method: "POST", body: form });
        const data = (await res.json()) as RecallApiResponse;
        if (token !== requestTokenRef.current) return;

        if (!res.ok || !data.reply) {
          setPhase("error");
          setErrorMessage(
            data.error ?? "Could not check your answer right now. Please try again.",
          );
          return;
        }

        const hasAudio = Boolean(data.audioBase64);
        const graded: GradedAnswer = {
          questionId: currentQuestion.id,
          answerText: data.answerText ?? input.text ?? "",
          remembered: Array.isArray(data.remembered) ? data.remembered : [],
          missed: Array.isArray(data.missed) ? data.missed : [],
          reply: data.reply,
          hasAudio,
        };

        setCurrentFeedback(graded);
        setGradedList((prev) => {
          const next = [...prev];
          next[questionIndex] = graded;
          return next;
        });
        setPhase("feedback");

        if (data.audioBase64) {
          const mime = data.mimeType ?? "audio/mpeg";
          const src = `data:${mime};base64,${data.audioBase64}`;
          audioSrcRef.current = src;
          const audio = ensureAudio();
          audio.onended = null;
          audio.src = src;
          audio.currentTime = 0;
          void audio.play().catch(() => {
            // User can tap Replay feedback if autoplay is blocked.
          });
        }
      } catch {
        if (token !== requestTokenRef.current) return;
        setPhase("error");
        setErrorMessage("Could not reach the server. Check your connection and try again.");
      }
    },
    [currentQuestion, ensureAudio, questionIndex, stopAudio],
  );

  const handleStartSpeaking = useCallback(async () => {
    if (phase === "starting" || phase === "recording" || phase === "grading") return;
    stopAudio();
    recorder.clearError();
    setErrorMessage(null);
    setPhase("starting");
    ensureAudio();

    const started = await recorder.start();
    if (started) {
      setPhase("recording");
    } else {
      setPhase("idle");
    }
  }, [ensureAudio, phase, recorder, stopAudio]);

  const handleStopAndSend = useCallback(async () => {
    ensureAudio();
    const blob = await recorder.stop();
    if (!blob || blob.size === 0) {
      setPhase("error");
      setErrorMessage(
        "No audio was captured. Speak after tapping Start speaking, or type what you remember.",
      );
      return;
    }
    void submitAnswer({ audio: blob });
  }, [ensureAudio, recorder, submitAnswer]);

  const handleCancelRecording = useCallback(() => {
    recorder.cancel();
    recorder.clearError();
    setPhase("idle");
  }, [recorder]);

  // Auto-send when the 25-second countdown naturally reaches zero.
  const prevRecordingRef = useRef(false);
  useEffect(() => {
    if (
      prevRecordingRef.current &&
      !recorder.isRecording &&
      recorder.secondsLeft === 0 &&
      phase === "recording"
    ) {
      void handleStopAndSend();
    }
    prevRecordingRef.current = recorder.isRecording;
  }, [handleStopAndSend, phase, recorder.isRecording, recorder.secondsLeft]);

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || phase === "grading" || phase === "recording" || phase === "starting") {
      return;
    }
    ensureAudio();
    setDraft("");
    void submitAnswer({ text: cleaned });
  };

  const handleReplayFeedback = useCallback(() => {
    if (!audioSrcRef.current) return;
    const audio = ensureAudio();
    audio.src = audioSrcRef.current;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Ignore playback rejection.
    });
  }, [ensureAudio]);

  const handleRetry = useCallback(() => {
    requestTokenRef.current += 1;
    stopAudio();
    recorder.clearError();
    setErrorMessage(null);
    setPhase("idle");
  }, [recorder, stopAudio]);

  const handleAdvance = useCallback(() => {
    stopAudio();
    audioSrcRef.current = null;

    if (!isLastQuestion) {
      setQuestionIndex((prev) => prev + 1);
      setCurrentFeedback(null);
      setDraft("");
      setErrorMessage(null);
      recorder.clearError();
      setPhase("idle");
      return;
    }

    const allAnswers = gradedList.filter(Boolean);
    const card: MemoryCardData = {
      storyId,
      storyTitle,
      savedAt: new Date().toISOString(),
      remembered: mergeUniquePoints(allAnswers.map((item) => item.remembered)),
      missed: mergeUniquePoints(allAnswers.map((item) => item.missed)),
    };

    setCompletedCard(card);
    setPhase("complete");
    onComplete(card);
  }, [gradedList, isLastQuestion, onComplete, recorder, stopAudio, storyId, storyTitle]);

  const languageHint =
    language === "hi-IN"
      ? "Speak in Hindi, Hinglish, or English, or type below."
      : "Speak in your own words, or type below.";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-ink/30 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] bg-surface border border-border-strong overflow-hidden flex flex-col max-h-[90vh] font-sans text-ink"
        style={{
          boxShadow: "var(--shadow-card)",
          overscrollBehavior: "contain",
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-border flex items-center justify-between gap-3"
          style={{ backgroundColor: "var(--narrator-wash)" }}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Chapter recall
            </p>
            <h2 id={titleId} className="font-story text-[20px] leading-tight text-ink truncate">
              {storyTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full border border-border bg-surface/90 text-ink inline-flex items-center justify-center hover:bg-surface transition-colors cursor-pointer shrink-0"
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

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {totalQuestions === 0 ? (
            <div className="rounded-2xl border border-border bg-paper p-5 space-y-3 text-center">
              <p className="text-sm text-muted">
                No recall questions are available for this story yet.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="h-10 px-5 rounded-full border border-border-strong bg-surface text-sm font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : phase === "complete" && completedCard ? (
            <MemoryCard card={completedCard} onClose={handleClose} />
          ) : currentQuestion ? (
            <>
              {/* Step indicator & question prompt */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  Question {questionIndex + 1} of {totalQuestions}
                </p>
                <p className="font-story text-[20px] leading-[1.6] text-ink">
                  {currentQuestion.question}
                </p>
              </div>

              {/* Idle: explicit Start speaking + typed fallback */}
              {phase === "idle" ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-border bg-paper/80 p-4 space-y-3">
                    <p className="text-xs text-muted leading-relaxed">
                      {languageHint}
                    </p>

                    {recorder.micError ? (
                      <p role="alert" aria-live="polite" className="text-xs font-medium text-danger">
                        {recorder.micError}
                      </p>
                    ) : null}

                    {!recorder.micDenied ? (
                      <button
                        type="button"
                        onClick={() => void handleStartSpeaking()}
                        className="w-full h-12 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" x2="12" y1="19" y2="22" />
                        </svg>
                        Start speaking
                      </button>
                    ) : null}
                  </div>

                  <form onSubmit={handleTextSubmit} className="space-y-2 pt-1 border-t border-border">
                    <label htmlFor={inputId} className="block text-xs font-medium text-muted">
                      Typed answer
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        ref={inputRef}
                        id={inputId}
                        type="text"
                        autoComplete="off"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Or type what you remember…"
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
                </div>
              ) : null}

              {/* Opening microphone */}
              {phase === "starting" ? (
                <div
                  className="rounded-2xl border border-border bg-paper/80 p-5 text-center space-y-1.5"
                  aria-live="polite"
                >
                  <p className="text-sm font-semibold text-ink">Opening microphone…</p>
                  <p className="text-xs text-muted">
                    Allow microphone access if your browser asks.
                  </p>
                </div>
              ) : null}

              {/* Recording */}
              {phase === "recording" ? (
                <div
                  className="rounded-2xl border p-5 space-y-4 bg-paper"
                  style={{ borderColor: "var(--brand)" }}
                  aria-live="polite"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-brand animate-pulse"
                        aria-hidden="true"
                      />
                      Listening to your recall
                    </span>
                    <span className="text-xs font-semibold text-muted tabular-nums">
                      {recorder.secondsLeft}s left
                    </span>
                  </div>

                  <p className="text-xs text-muted">
                    Tap <strong>Stop and send</strong> when you finish speaking.
                  </p>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleStopAndSend()}
                      className="flex-1 h-12 rounded-full bg-brand text-white hover:bg-brand-hover text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="6" y="6" width="12" height="12" rx="2" />
                      </svg>
                      Stop and send
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRecording}
                      className="h-12 px-4 rounded-full border border-border-strong bg-surface text-sm font-medium text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Grading */}
              {phase === "grading" ? (
                <div
                  className="rounded-2xl border border-border bg-paper/80 p-5 space-y-2"
                  aria-live="polite"
                >
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                    <span
                      className="w-2 h-2 rounded-full bg-brand animate-pulse"
                      aria-hidden="true"
                    />
                    Checking your recall…
                  </div>
                  <p className="text-xs text-muted">
                    Matching your answer against the story key points.
                  </p>
                </div>
              ) : null}

              {/* Feedback after grading */}
              {phase === "feedback" && currentFeedback ? (
                <div className="space-y-4" aria-live="polite">
                  {currentFeedback.answerText ? (
                    <div className="rounded-xl border border-border bg-paper/70 px-4 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted mb-0.5">
                        Your answer
                      </p>
                      <p className="text-sm text-ink leading-relaxed">
                        {currentFeedback.answerText}
                      </p>
                    </div>
                  ) : null}

                  {/* Gentle reply + Replay feedback */}
                  <div
                    className="rounded-2xl border border-border-strong p-4 space-y-3"
                    style={{ backgroundColor: "var(--narrator-wash)" }}
                  >
                    <p className="font-story text-[18px] leading-[1.6] text-ink">
                      {currentFeedback.reply}
                    </p>

                    {currentFeedback.hasAudio ? (
                      <button
                        type="button"
                        onClick={handleReplayFeedback}
                        className="h-9 px-3.5 rounded-full bg-surface border border-border-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-paper-elevated transition-colors cursor-pointer"
                      >
                        <svg
                          width="11"
                          height="11"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                        Replay feedback
                      </button>
                    ) : null}
                  </div>

                  {/* What you remembered */}
                  <div className="rounded-xl border border-border bg-paper p-3.5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink">
                      What you remembered
                    </p>
                    {currentFeedback.remembered.length > 0 ? (
                      <ul className="space-y-1.5 pl-4 list-disc text-sm text-ink leading-relaxed marker:text-muted">
                        {currentFeedback.remembered.map((point, idx) => (
                          <li key={`${idx}-${point}`}>{point}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted">
                        Nothing matched yet. That is okay, revisit the lines below.
                      </p>
                    )}
                  </div>

                  {/* Worth revisiting */}
                  {currentFeedback.missed.length > 0 ? (
                    <div
                      className="rounded-xl border border-brand/20 bg-paper p-3.5 space-y-2"
                      style={{ backgroundColor: "var(--lion-wash)" }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand">
                        Worth revisiting
                      </p>
                      <ul className="space-y-1.5 pl-4 list-disc text-sm text-ink leading-relaxed marker:text-brand/70">
                        {currentFeedback.missed.map((point, idx) => (
                          <li key={`${idx}-${point}`}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-sm font-medium text-muted px-1">
                      You caught every key point.
                    </p>
                  )}

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={handleAdvance}
                      className="w-full sm:w-auto h-11 px-6 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {isLastQuestion ? "Save Memory Card" : "Next question"}
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Error state */}
              {phase === "error" && errorMessage ? (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-2xl border border-danger/30 bg-paper p-4 space-y-3"
                >
                  <p className="text-sm font-medium text-danger">{errorMessage}</p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="h-9 px-4 rounded-full border border-border-strong bg-surface text-xs font-semibold text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
