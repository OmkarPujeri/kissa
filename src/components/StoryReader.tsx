"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AskSheet, type AskCharacterOption, type AskPhase } from "@/components/AskSheet";
import { MemoryCard } from "@/components/MemoryCard";
import { PlayerDock } from "@/components/PlayerDock";
import { RecallPanel } from "@/components/RecallPanel";
import { ScriptView } from "@/components/ScriptView";
import { useAudioQueue } from "@/hooks/useAudioQueue";
import { useRecorder } from "@/hooks/useRecorder";
import {
  loadMemoryCardForStory,
  saveMemoryCard,
  type MemoryCardData,
} from "@/lib/memory";
import { COLOR_VAR, languageLabel, resolveCharacterColor, type StoryDetail } from "@/lib/types";

interface StoryReaderProps {
  story: StoryDetail;
}

const WASH_VAR: Record<string, string> = {
  ink: "var(--narrator-wash)",
  lion: "var(--lion-wash)",
  rabbit: "var(--rabbit-wash)",
  plum: "var(--plum-wash)",
};

interface AskResponsePayload {
  question?: string;
  answer?: string;
  audioBase64?: string;
  mimeType?: string;
  contextMaxIdx?: number;
  error?: string;
}

export function StoryReader({ story }: StoryReaderProps) {
  const queue = useAudioQueue({
    storyId: story.id,
    segments: story.segments,
  });
  const recorder = useRecorder();
  const { togglePlay, pause, seekTo } = queue;

  const characterOptions = useMemo<AskCharacterOption[]>(() => {
    let nonNarratorIdx = 0;
    return story.characters.map((c) => {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      return {
        id: c.id,
        name: c.name,
        persona: c.persona,
        colorVar: COLOR_VAR[color],
        washVar: WASH_VAR[color] ?? "var(--narrator-wash)",
      };
    });
  }, [story.characters]);

  const askableCharacters = useMemo(() => {
    const nonNarrator = characterOptions.filter((c) => c.id !== "narrator");
    return nonNarrator.length > 0 ? nonNarrator : characterOptions;
  }, [characterOptions]);

  const characterMap = useMemo(() => {
    return new Map(characterOptions.map((c) => [c.id, c]));
  }, [characterOptions]);

  const inferredCharacterId = useMemo(() => {
    for (let i = queue.currentIndex; i >= 0; i--) {
      const sid = story.segments[i]?.speakerId;
      if (sid && sid !== "narrator" && characterMap.has(sid)) return sid;
    }
    return askableCharacters[0]?.id ?? story.characters[0]?.id ?? "narrator";
  }, [askableCharacters, characterMap, queue.currentIndex, story.characters, story.segments]);

  const [manualCharacterId, setManualCharacterId] = useState<string | null>(null);
  const selectedCharacterId = manualCharacterId ?? inferredCharacterId;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [askPhase, setAskPhase] = useState<AskPhase>("idle");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askError, setAskError] = useState<string | null>(null);
  const [contextMaxIdx, setContextMaxIdx] = useState<number | null>(null);
  const [wasPlayingBeforeAsk, setWasPlayingBeforeAsk] = useState(false);

  // Phase 4: Chapter recall, Memory Card, and "Before we go on" (?revisit=1)
  const [savedCard, setSavedCard] = useState<MemoryCardData | null>(null);
  const [recallOpen, setRecallOpen] = useState(false);
  const [showRevisitPrompt, setShowRevisitPrompt] = useState(false);
  const [showSavedCard, setShowSavedCard] = useState(false);

  const replyAudioRef = useRef<HTMLAudioElement | null>(null);
  const replyAudioSrcRef = useRef<string | null>(null);
  const askTokenRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const card = loadMemoryCardForStory(story.id);
      if (card) setSavedCard(card);
      const isForcedRevisit =
        new URLSearchParams(window.location.search).get("revisit") === "1";
      if (isForcedRevisit || (card && card.missed.length > 0)) {
        setShowRevisitPrompt(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [story.id]);

  const ensureReplyAudio = useCallback(() => {
    if (!replyAudioRef.current) {
      replyAudioRef.current = new Audio();
      replyAudioRef.current.preload = "auto";
    }
    return replyAudioRef.current;
  }, []);

  const stopReplyAudio = useCallback(() => {
    if (replyAudioRef.current) {
      replyAudioRef.current.pause();
      replyAudioRef.current.onended = null;
    }
  }, []);

  const playFiller = useCallback(() => {
    const audio = ensureReplyAudio();
    const fillerUrl = story.language === "hi-IN" ? "/fillers/hi-IN.mp3" : "/fillers/en-IN.mp3";
    audio.src = fillerUrl;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // autoplay blocked safely ignored
    });
  }, [ensureReplyAudio, story.language]);

  const submitAsk = useCallback(
    async (input: { audio?: Blob; text?: string }) => {
      const token = ++askTokenRef.current;
      setAskPhase("thinking");
      setAskError(null);
      setAnswer("");
      if (input.text) setQuestion(input.text);
      else setQuestion("");
      setContextMaxIdx(null);

      playFiller();

      const form = new FormData();
      form.append("storyId", story.id);
      form.append("index", String(queue.currentIndex));
      form.append("characterId", selectedCharacterId);
      if (input.audio) {
        const ext = input.audio.type.includes("mp4") ? "mp4" : "webm";
        form.append("audio", input.audio, `question.${ext}`);
      } else if (input.text) {
        form.append("text", input.text);
      }

      try {
        const res = await fetch("/api/ask", { method: "POST", body: form });
        const data = (await res.json()) as AskResponsePayload;
        if (token !== askTokenRef.current) return;

        if (!res.ok || !data.answer) {
          stopReplyAudio();
          setAskPhase("error");
          setAskError(data.error ?? "That did not go through. Try asking again.");
          return;
        }

        setQuestion(data.question ?? input.text ?? "");
        setAnswer(data.answer);
        setContextMaxIdx(data.contextMaxIdx ?? queue.currentIndex);
        setAskPhase("answering");

        if (data.audioBase64) {
          const mime = data.mimeType ?? "audio/mpeg";
          const src = `data:${mime};base64,${data.audioBase64}`;
          replyAudioSrcRef.current = src;
          const audio = ensureReplyAudio();
          audio.onended = null;
          audio.src = src;
          audio.currentTime = 0;
          void audio.play().catch(() => {
            // user can tap Replay reply
          });
        }
      } catch {
        if (token !== askTokenRef.current) return;
        stopReplyAudio();
        setAskPhase("error");
        setAskError("Could not reach the server. Check your connection and try again.");
      }
    },
    [ensureReplyAudio, playFiller, queue.currentIndex, selectedCharacterId, stopReplyAudio, story.id],
  );

  const handleOpenAsk = useCallback(() => {
    if (!sheetOpen) {
      setWasPlayingBeforeAsk(queue.status === "playing" || queue.status === "loading");
    }
    pause();
    stopReplyAudio();
    recorder.cancel();
    recorder.clearError();
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setAskPhase("idle");
    setSheetOpen(true);
    ensureReplyAudio();
  }, [ensureReplyAudio, pause, queue.status, recorder, sheetOpen, stopReplyAudio]);

  const handleOpenRecall = useCallback(() => {
    pause();
    stopReplyAudio();
    recorder.cancel();
    setSheetOpen(false);
    setShowSavedCard(false);
    setShowRevisitPrompt(false);
    setRecallOpen(true);
  }, [pause, recorder, stopReplyAudio]);

  const handleRecallComplete = useCallback((card: MemoryCardData) => {
    saveMemoryCard(card);
    setSavedCard(card);
  }, []);

  const handleStartRecording = useCallback(async () => {
    if (askPhase === "starting" || askPhase === "recording" || askPhase === "thinking") return;
    stopReplyAudio();
    recorder.clearError();
    setAskError(null);
    setAskPhase("starting");
    ensureReplyAudio();

    const started = await recorder.start();
    if (started) {
      setAskPhase("recording");
    } else {
      setAskPhase("idle");
    }
  }, [askPhase, ensureReplyAudio, recorder, stopReplyAudio]);

  const handleStopAndSendRecording = useCallback(async () => {
    const blob = await recorder.stop();
    if (!blob || blob.size === 0) {
      setAskPhase("error");
      setAskError("No audio was captured. Speak clearly after tapping Start speaking, or type your question.");
      return;
    }
    void submitAsk({ audio: blob });
  }, [recorder, submitAsk]);

  const handleCancelRecording = useCallback(() => {
    recorder.cancel();
    recorder.clearError();
    setAskPhase("idle");
  }, [recorder]);

  const prevRecordingRef = useRef(false);
  useEffect(() => {
    if (
      prevRecordingRef.current &&
      !recorder.isRecording &&
      recorder.secondsLeft === 0 &&
      askPhase === "recording"
    ) {
      void handleStopAndSendRecording();
    }
    prevRecordingRef.current = recorder.isRecording;
  }, [askPhase, handleStopAndSendRecording, recorder.isRecording, recorder.secondsLeft]);

  const handleCloseSheet = useCallback(() => {
    askTokenRef.current++;
    stopReplyAudio();
    recorder.cancel();
    setSheetOpen(false);
    setAskPhase("idle");
    setAskError(null);
    if (wasPlayingBeforeAsk) {
      setWasPlayingBeforeAsk(false);
      seekTo(queue.currentIndex);
    }
  }, [queue.currentIndex, recorder, seekTo, stopReplyAudio, wasPlayingBeforeAsk]);

  const handleReplayReply = useCallback(() => {
    if (!replyAudioSrcRef.current) return;
    const audio = ensureReplyAudio();
    audio.src = replyAudioSrcRef.current;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // ignore
    });
  }, [ensureReplyAudio]);

  const handleAskAgain = useCallback(() => {
    stopReplyAudio();
    recorder.clearError();
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setAskPhase("idle");
  }, [recorder, stopReplyAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "button" || tag === "a") return;

      if (e.code === "Space" && !sheetOpen && !recallOpen) {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "KeyM" && !e.repeat && !sheetOpen && !recallOpen) {
        e.preventDefault();
        handleOpenAsk();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleOpenAsk, recallOpen, sheetOpen, togglePlay]);

  useEffect(() => {
    const audioElRef = replyAudioRef;
    const tokenRef = askTokenRef;
    return () => {
      tokenRef.current++;
      audioElRef.current?.pause();
    };
  }, []);

  const currentSeg = story.segments[queue.currentIndex];
  const revisitPoint =
    savedCard?.missed[0] ?? story.recallQuestions[0]?.question ?? null;
  const leadCharacter = askableCharacters[0];

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-10 bg-paper/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-[66ch] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex-1 flex items-center justify-start min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] pr-2 text-sm font-medium text-muted hover:text-ink transition-colors shrink-0"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span className="hidden sm:inline">Library</span>
            </Link>
          </div>

          <div className="min-w-0 text-center shrink">
            <h1 className="font-story text-[18px] sm:text-[20px] leading-tight text-ink truncate">
              {story.title}
            </h1>
            <p className="text-xs text-muted truncate">
              {languageLabel(story.language)}
            </p>
          </div>

          <div className="flex-1 flex items-center justify-end gap-1.5 min-w-0" aria-label={`Cast for ${story.title}`}>
            {story.characters.map((c) => {
              const meta = characterMap.get(c.id);
              const isCurrent = currentSeg?.speakerId === c.id;
              return (
                <span
                  key={c.id}
                  title={c.name}
                  className="rounded-full transition-transform"
                  style={{
                    width: isCurrent ? "10px" : "8px",
                    height: isCurrent ? "10px" : "8px",
                    backgroundColor: meta?.colorVar ?? "var(--ink)",
                    opacity: isCurrent ? 1 : 0.4,
                  }}
                />
              );
            })}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* "Before we go on" return-visit prompt (also triggered via ?revisit=1) */}
        {showRevisitPrompt && revisitPoint ? (
          <div className="w-full max-w-[66ch] mx-auto px-4 sm:px-6 pt-5">
            <div
              className="rounded-2xl border border-border-strong p-4 sm:p-5 space-y-3"
              style={{
                backgroundColor: leadCharacter?.washVar ?? "var(--narrator-wash)",
                boxShadow: "var(--shadow-card)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className="text-xs font-semibold uppercase tracking-[0.08em]"
                  style={{ color: leadCharacter?.colorVar ?? "var(--brand)" }}
                >
                  Before we go on
                </p>
                <button
                  type="button"
                  onClick={() => setShowRevisitPrompt(false)}
                  className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
                >
                  Skip
                </button>
              </div>
              <p className="font-story text-[18px] leading-[1.6] text-ink">
                {savedCard?.missed[0]
                  ? `Quick check from last time: do you remember this detail? "${revisitPoint}"`
                  : revisitPoint}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenRecall}
                  className="h-9 px-4 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-xs font-semibold transition-colors cursor-pointer"
                >
                  Answer by voice or text
                </button>
                <button
                  type="button"
                  onClick={() => setShowRevisitPrompt(false)}
                  className="h-9 px-3.5 rounded-full border border-border-strong bg-surface text-xs font-medium text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
                >
                  Continue story
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <ScriptView
          characters={story.characters}
          segments={story.segments}
          currentIndex={queue.currentIndex}
          isPlaying={queue.status === "playing"}
          onSelectSegment={queue.seekTo}
        />

        {/* End-of-chapter recall entry card */}
        {story.recallQuestions.length > 0 ? (
          <div className="w-full max-w-[66ch] mx-auto px-4 sm:px-6 -mt-28 pb-36 space-y-4">
            <div
              className="rounded-2xl bg-surface border border-border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="space-y-1">
                <h2 className="font-story text-[22px] leading-tight text-ink">
                  {queue.status === "ended" ? "Finished the chapter" : "End of chapter recall"}
                </h2>
                <p className="text-sm text-muted">
                  Answer {story.recallQuestions.length} short questions to save a Memory Card (no score).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenRecall}
                  className="h-11 px-5 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-sm font-semibold transition-colors cursor-pointer"
                >
                  {savedCard ? "Retake recall" : "Check recall"}
                </button>
                {savedCard ? (
                  <button
                    type="button"
                    onClick={() => setShowSavedCard((prev) => !prev)}
                    className="h-11 px-4 rounded-full border border-border-strong bg-paper text-sm font-medium text-ink hover:bg-paper-elevated transition-colors cursor-pointer"
                  >
                    {showSavedCard ? "Hide card" : "View Memory Card"}
                  </button>
                ) : null}
              </div>
            </div>

            {showSavedCard && savedCard ? (
              <MemoryCard card={savedCard} onClose={() => setShowSavedCard(false)} />
            ) : null}
          </div>
        ) : null}
      </main>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        status={queue.status}
        error={queue.error}
        hasSavedResume={queue.hasSavedResume}
        characters={askableCharacters}
        selectedCharacterId={selectedCharacterId}
        askBusy={askPhase === "thinking"}
        onSelectCharacter={(id) => setManualCharacterId(id)}
        onTogglePlay={queue.togglePlay}
        onPrev={() => queue.seekTo(queue.currentIndex - 1)}
        onNext={() => queue.seekTo(queue.currentIndex + 1)}
        onOpenAsk={handleOpenAsk}
      />

      <AskSheet
        open={sheetOpen}
        phase={askPhase}
        secondsLeft={recorder.secondsLeft}
        currentLineNumber={queue.currentIndex + 1}
        characters={askableCharacters}
        selectedCharacterId={selectedCharacterId}
        question={question}
        answer={answer}
        error={askError}
        micDenied={recorder.micDenied}
        micError={recorder.micError}
        contextMaxIdx={contextMaxIdx}
        onSelectCharacter={(id) => setManualCharacterId(id)}
        onStartRecording={() => void handleStartRecording()}
        onStopAndSendRecording={() => void handleStopAndSendRecording()}
        onCancelRecording={handleCancelRecording}
        onSubmitText={(text) => void submitAsk({ text })}
        onReplayReply={handleReplayReply}
        onAskAgain={handleAskAgain}
        onClose={handleCloseSheet}
      />

      <RecallPanel
        open={recallOpen}
        storyId={story.id}
        storyTitle={story.title}
        language={story.language}
        questions={story.recallQuestions}
        onComplete={handleRecallComplete}
        onClose={() => setRecallOpen(false)}
      />
    </div>
  );
}
