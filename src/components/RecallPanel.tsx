"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { MemoryCard, type MemoryCardData } from "@/components/MemoryCard";
import { useRecorder } from "@/hooks/useRecorder";
import type { LanguageCode } from "@/lib/schema";

export interface RecallQuestionItem {
  id: string;
  position: number;
  question: string;
}

export interface RecallPanelProps {
  storyId: string;
  storyTitle: string;
  language: LanguageCode;
  narrator?: string;
  questions: RecallQuestionItem[];
  onComplete: (card: MemoryCardData) => void;
  onClose?: () => void;
}

type RecallPhase = "idle" | "starting" | "recording" | "grading" | "feedback" | "error" | "complete";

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

function languageHint(language: LanguageCode): string {
  if (language === "mr-IN") return "मराठीत बोला किंवा खाली टाइप करा.";
  if (language === "hi-IN" || language === "hinglish") {
    return "Speak in Hindi, Hinglish, or English, or type below.";
  }
  return "Speak in your own words, or type below.";
}

export function RecallPanel({
  storyId,
  storyTitle,
  language,
  narrator,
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
  const prevRecordingRef = useRef(false);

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

  useEffect(() => {
    if (recorder.micDenied && phase === "idle") inputRef.current?.focus();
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
      form.append("language", language);
      if (narrator) form.append("speaker", narrator);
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
          setErrorMessage(data.error ?? "Could not check your answer right now. Please try again.");
          return;
        }

        const graded: GradedAnswer = {
          questionId: currentQuestion.id,
          answerText: data.answerText ?? input.text ?? "",
          remembered: Array.isArray(data.remembered) ? data.remembered : [],
          missed: Array.isArray(data.missed) ? data.missed : [],
          reply: data.reply,
          hasAudio: Boolean(data.audioBase64),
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
          void audio.play().catch(() => {});
        }
      } catch {
        if (token !== requestTokenRef.current) return;
        setPhase("error");
        setErrorMessage("Could not reach the server. Check your connection and try again.");
      }
    },
    [currentQuestion, ensureAudio, language, narrator, questionIndex, stopAudio],
  );

  const handleStartSpeaking = useCallback(async () => {
    if (phase === "starting" || phase === "recording" || phase === "grading") return;
    stopAudio();
    recorder.clearError();
    setErrorMessage(null);
    setPhase("starting");
    ensureAudio();
    const started = await recorder.start();
    setPhase(started ? "recording" : "idle");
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
    if (!cleaned || phase === "grading" || phase === "recording" || phase === "starting") return;
    ensureAudio();
    setDraft("");
    void submitAnswer({ text: cleaned });
  };

  const handleReplayFeedback = useCallback(() => {
    if (!audioSrcRef.current) return;
    const audio = ensureAudio();
    audio.src = audioSrcRef.current;
    audio.currentTime = 0;
    void audio.play().catch(() => {});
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

  if (totalQuestions === 0) {
    return (
      <div className="p-5">
        <p className="text-sm text-muted">No recall questions are available for this story yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <h2 id={titleId} className="font-story text-[26px] leading-none text-ink">
          Chapter Recall
        </h2>
        <p className="mt-1.5 text-sm text-muted">Speak or type your answers to save a memory card.</p>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {phase === "complete" && completedCard ? (
          <MemoryCard card={completedCard} onClose={onClose} />
        ) : currentQuestion ? (
          <>
            <div>
              <p className="mono-label text-muted">
                Question {questionIndex + 1} of {totalQuestions}
              </p>
              <p className="mt-2 font-story text-[21px] leading-[1.5] text-ink">
                {currentQuestion.question}
              </p>
            </div>

            {phase === "idle" ? (
              <div className="space-y-4">
                <div className="space-y-3 rounded-lg border border-border bg-paper p-4">
                  <p className="text-xs leading-relaxed text-muted">{languageHint(language)}</p>
                  {recorder.micError ? (
                    <p role="alert" aria-live="polite" className="text-xs font-medium text-danger">
                      {recorder.micError}
                    </p>
                  ) : null}
                  {!recorder.micDenied ? (
                    <button
                      type="button"
                      onClick={() => void handleStartSpeaking()}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                    >
                      <svg
                        width="15"
                        height="15"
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
                  ) : (
                    <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
                      Mic is off. Type your answer below.
                    </p>
                  )}
                </div>

                <form onSubmit={handleTextSubmit} className="space-y-2 border-t border-border pt-4">
                  <label htmlFor={inputId} className="block text-xs font-medium text-muted">
                    Typed answer
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={inputRef}
                      maxLength={1000}
                      id={inputId}
                      type="text"
                      autoComplete="off"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Or type what you remember..."
                      className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-paper px-3.5 text-sm text-ink placeholder:text-muted/80 focus:border-ink focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      className="inline-flex h-11 shrink-0 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </form>
              </div>
            ) : null}

            {phase === "starting" ? (
              <div className="rounded-lg border border-border bg-paper p-4 text-center" aria-live="polite">
                <p className="text-sm font-semibold text-ink">Opening microphone...</p>
                <p className="mt-1 text-xs text-muted">Allow microphone access if your browser asks.</p>
              </div>
            ) : null}

            {phase === "recording" ? (
              <div className="space-y-3 rounded-lg border border-accent bg-paper p-4" aria-live="polite">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                    Listening to your recall
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted tabular-nums">
                    {recorder.secondsLeft}s left
                  </span>
                </div>
                <p className="text-xs text-muted">Tap Stop and send when you finish speaking.</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleStopAndSend()}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                  >
                    Stop and send
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelRecording}
                    className="inline-flex h-11 items-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}

            {phase === "grading" ? (
              <div className="rounded-lg border border-border bg-paper p-4" aria-live="polite">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                  Checking your recall...
                </p>
                <p className="mt-1 text-xs text-muted">
                  Matching your answer against the story key points.
                </p>
              </div>
            ) : null}

            {phase === "feedback" && currentFeedback ? (
              <div className="space-y-3" aria-live="polite">
                {currentFeedback.answerText ? (
                  <div className="rounded-lg border border-border bg-paper px-3.5 py-2.5">
                    <p className="mono-label mb-1 text-muted">Your answer</p>
                    <p className="text-sm leading-relaxed text-ink">{currentFeedback.answerText}</p>
                  </div>
                ) : null}

                <div className="rounded-xl border border-border-strong bg-paper/75 p-4">
                  <p className="font-story text-[18px] leading-[1.6] text-ink">{currentFeedback.reply}</p>
                  {currentFeedback.hasAudio ? (
                    <button
                      type="button"
                      onClick={handleReplayFeedback}
                      className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
                    >
                      <svg
                        width="10"
                        height="10"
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

                <div className="rounded-lg border border-border bg-paper p-3.5">
                  <p className="mono-label mb-2 text-ink">What you remembered</p>
                  {currentFeedback.remembered.length > 0 ? (
                    <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink marker:text-muted">
                      {currentFeedback.remembered.map((point, idx) => (
                        <li key={`${idx}-${point}`}>{point}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted">
                      Nothing matched yet. That is okay, revisit the lines.
                    </p>
                  )}
                </div>

                {currentFeedback.missed.length > 0 ? (
                  <div className="rounded-xl border border-accent/30 bg-accent-soft p-3.5">
                    <p className="mono-label mb-2 text-accent">Worth revisiting</p>
                    <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink marker:text-accent/70">
                      {currentFeedback.missed.map((point, idx) => (
                        <li key={`${idx}-${point}`}>{point}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="px-1 text-sm font-medium text-muted">You caught every key point.</p>
                )}

                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex h-11 w-full items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                >
                  {isLastQuestion ? "Save Memory Card" : "Next question"}
                </button>
              </div>
            ) : null}

            {phase === "error" && errorMessage ? (
              <div
                role="alert"
                aria-live="polite"
                className="space-y-3 rounded-lg border border-danger/30 bg-paper p-4"
              >
                <p className="text-sm font-medium text-danger">{errorMessage}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex h-9 items-center rounded-md border border-border-strong bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
