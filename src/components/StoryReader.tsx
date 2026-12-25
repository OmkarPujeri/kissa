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
import { languageTag } from "@/lib/languages";
import {
  loadMemoryCardForStory,
  saveMemoryCard,
  type MemoryCardData,
} from "@/lib/memory";
import { resolveCharacterColor, type StoryDetail } from "@/lib/types";

interface StoryReaderProps {
  story: StoryDetail;
  author?: string;
}

const AVATAR_STYLE: Record<string, { bg: string; text: string }> = {
  ink: { bg: "#F4C95D", text: "#08111E" },
  lion: { bg: "#F59E0B", text: "#08111E" },
  rabbit: { bg: "#60A5FA", text: "#08111E" },
  plum: { bg: "#2DD4BF", text: "#08111E" },
};

const WASH_VAR: Record<string, string> = {
  ink: "rgba(244, 201, 93, 0.12)",
  lion: "rgba(245, 158, 11, 0.14)",
  rabbit: "rgba(96, 165, 250, 0.14)",
  plum: "rgba(45, 212, 191, 0.14)",
};

interface AskResponsePayload {
  question?: string;
  answer?: string;
  audioBase64?: string;
  mimeType?: string;
  contextMaxIdx?: number;
  error?: string;
}

export function StoryReader({ story, author }: StoryReaderProps) {
  const queue = useAudioQueue({ storyId: story.id, segments: story.segments });
  const recorder = useRecorder();
  const { togglePlay, pause, seekTo } = queue;

  const characterOptions = useMemo<
    Array<AskCharacterOption & { avatarBg: string; avatarText: string }>
  >(() => {
    let nonNarratorIdx = 0;
    return story.characters.map((c) => {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      const avatar = AVATAR_STYLE[color] ?? AVATAR_STYLE.ink;
      return {
        id: c.id,
        name: c.name,
        persona: c.persona,
        colorVar: avatar.bg,
        washVar: WASH_VAR[color] ?? WASH_VAR.ink,
        avatarBg: avatar.bg,
        avatarText: avatar.text,
      };
    });
  }, [story.characters]);

  const askableCharacters = useMemo(() => {
    const nonNarrator = characterOptions.filter((c) => c.id !== "narrator");
    return nonNarrator.length > 0 ? nonNarrator : characterOptions;
  }, [characterOptions]);

  const characterMap = useMemo(
    () => new Map(characterOptions.map((c) => [c.id, c])),
    [characterOptions],
  );

  const inferredCharacterId = useMemo(() => {
    for (let i = queue.currentIndex; i >= 0; i--) {
      const sid = story.segments[i]?.speakerId;
      if (sid && sid !== "narrator" && characterMap.has(sid)) return sid;
    }
    return askableCharacters[0]?.id ?? story.characters[0]?.id ?? "narrator";
  }, [askableCharacters, characterMap, queue.currentIndex, story.characters, story.segments]);

  const [manualCharacterId, setManualCharacterId] = useState<string | null>(null);
  const selectedCharacterId = manualCharacterId ?? inferredCharacterId;

  const [companionTab, setCompanionTab] = useState<"ask" | "recall">("ask");
  const [mobileView, setMobileView] = useState<"story" | "companion">("story");

  const [askPhase, setAskPhase] = useState<AskPhase>("idle");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askError, setAskError] = useState<string | null>(null);
  const [contextMaxIdx, setContextMaxIdx] = useState<number | null>(null);

  const [savedCard, setSavedCard] = useState<MemoryCardData | null>(null);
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
      const forced = new URLSearchParams(window.location.search).get("revisit") === "1";
      if (forced || (card && card.missed.length > 0)) setShowRevisitPrompt(true);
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
    audio.src = story.language === "en-IN" ? "/fillers/en-IN.mp3" : "/fillers/hi-IN.mp3";
    audio.currentTime = 0;
    void audio.play().catch(() => {});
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
          void audio.play().catch(() => {});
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

  const scrollToTopOnMobile = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleOpenAsk = useCallback(() => {
    pause();
    stopReplyAudio();
    recorder.cancel();
    recorder.clearError();
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setAskPhase("idle");
    setCompanionTab("ask");
    setMobileView("companion");
    scrollToTopOnMobile();
    ensureReplyAudio();
  }, [ensureReplyAudio, pause, recorder, scrollToTopOnMobile, stopReplyAudio]);

  const handleOpenRecall = useCallback(() => {
    pause();
    stopReplyAudio();
    recorder.cancel();
    setShowSavedCard(false);
    setShowRevisitPrompt(false);
    setCompanionTab("recall");
    setMobileView("companion");
    scrollToTopOnMobile();
  }, [pause, recorder, scrollToTopOnMobile, stopReplyAudio]);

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
    setAskPhase(started ? "recording" : "idle");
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

  const handleReplayReply = useCallback(() => {
    if (!replyAudioSrcRef.current) return;
    const audio = ensureReplyAudio();
    audio.src = replyAudioSrcRef.current;
    audio.currentTime = 0;
    void audio.play().catch(() => {});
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

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "KeyM" && !e.repeat) {
        e.preventDefault();
        handleOpenAsk();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleOpenAsk, togglePlay]);

  useEffect(() => {
    const audioElRef = replyAudioRef;
    const tokenRef = askTokenRef;
    return () => {
      tokenRef.current++;
      audioElRef.current?.pause();
    };
  }, []);

  const currentSeg = story.segments[queue.currentIndex];
  const currentSpeaker = characterMap.get(currentSeg?.speakerId ?? "");
  const revisitPoint = savedCard?.missed[0] ?? story.recallQuestions[0]?.question ?? null;
  const leadCharacter = askableCharacters[0];

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-8">
          <Link
            href="/listen"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 pr-1 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="hidden sm:inline">Library</span>
          </Link>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="truncate font-story text-[19px] leading-tight text-ink sm:text-[22px]">
              {story.title}
            </h1>
            <p className="flex items-center justify-center gap-1.5 truncate text-xs text-muted sm:justify-start">
              <span className="truncate">{author ?? "Kissa Library"}</span>
              <span className="shrink-0 rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink">
                {languageTag(story.language)}
              </span>
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 lg:flex" aria-label={`Cast for ${story.title}`}>
            {story.characters.map((c) => {
              const meta = characterMap.get(c.id);
              const active = currentSeg?.speakerId === c.id;
              return (
                <span
                  key={c.id}
                  title={`${c.name}: ${c.persona}`}
                  className={[
                    "inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium transition-all",
                    active
                      ? "border-accent/65 bg-accent-soft text-ink"
                      : "border-border bg-surface text-muted",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{
                      backgroundColor: active
                        ? meta?.avatarBg ?? "#F4C95D"
                        : "rgba(244, 239, 230, 0.12)",
                      color: active ? meta?.avatarText ?? "#08111E" : "#F4EFE6",
                    }}
                  >
                    {c.name.slice(0, 1)}
                  </span>
                  <span>{c.name}</span>
                  {active && queue.status === "playing" ? (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
                    />
                  ) : null}
                </span>
              );
            })}
          </div>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-border px-4 py-2 sm:px-8 lg:hidden" aria-label={`Cast for ${story.title}`}>
          {story.characters.map((c) => {
            const meta = characterMap.get(c.id);
            const active = currentSeg?.speakerId === c.id;
            return (
              <span
                key={c.id}
                className={[
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  active
                    ? "border-accent/65 bg-accent-soft text-ink"
                    : "border-border bg-surface text-muted",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: meta?.avatarBg ?? "#F4C95D" }}
                />
                {c.name}
              </span>
            );
          })}
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-44 pt-4 sm:px-8 sm:pt-6">
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1 lg:hidden" role="tablist" aria-label="Reader view">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "story"}
            onClick={() => setMobileView("story")}
            className={[
              "h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer",
              mobileView === "story" ? "bg-accent text-accent-ink" : "text-muted",
            ].join(" ")}
          >
            Story
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "companion"}
            onClick={() => setMobileView("companion")}
            className={[
              "h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer",
              mobileView === "companion" ? "bg-accent text-accent-ink" : "text-muted",
            ].join(" ")}
          >
            Ask & Recall
          </button>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <div className={mobileView === "story" ? "block" : "hidden lg:block"}>
            {showRevisitPrompt && revisitPoint ? (
              <div
                className="mb-5 rounded-lg border border-border-strong border-l-4 p-4 sm:p-5"
                style={{
                  backgroundColor: leadCharacter?.washVar ?? "var(--narrator-wash)",
                  borderLeftColor: "var(--accent)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="mono-label text-accent">Before we go on</p>
                  <button
                    type="button"
                    onClick={() => setShowRevisitPrompt(false)}
                    className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
                  >
                    Skip
                  </button>
                </div>
                <p className="mt-2 font-story text-[19px] leading-[1.55] text-ink">
                  {savedCard?.missed[0]
                    ? `Quick check from last time: do you remember this detail? "${revisitPoint}"`
                    : revisitPoint}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenRecall}
                    className="inline-flex h-9 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                  >
                    Answer by voice or text
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRevisitPrompt(false)}
                    className="inline-flex h-9 items-center rounded-md border border-border-strong bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
                  >
                    Continue story
                  </button>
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

            {story.recallQuestions.length > 0 ? (
              <div className="mt-2 space-y-4">
                <div className="flex flex-col justify-between gap-4 rounded-lg border border-border-strong bg-surface p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="mono-label text-muted">Chapter recall</p>
                    <h2 className="mt-1 font-story text-[24px] leading-tight text-ink">
                      {queue.status === "ended" ? "Finished the chapter" : "Lock in what you remember"}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Answer {story.recallQuestions.length} short questions to save a Memory Card. No score.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenRecall}
                      className="inline-flex h-11 items-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                    >
                      {savedCard ? "Retake recall" : "Check recall"}
                    </button>
                    {savedCard ? (
                      <button
                        type="button"
                        onClick={() => setShowSavedCard((prev) => !prev)}
                        className="inline-flex h-11 items-center rounded-md border border-border-strong bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-paper-elevated cursor-pointer"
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
          </div>

          <aside className={mobileView === "companion" ? "block" : "hidden lg:block lg:sticky lg:top-24"}>
            <div
              className="overflow-hidden rounded-lg border border-border-strong bg-surface"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="grid grid-cols-2 gap-1 border-b border-border bg-paper/75 p-1.5" role="tablist" aria-label="Companion panel">
                <button
                  type="button"
                  role="tab"
                  aria-selected={companionTab === "ask"}
                  onClick={() => {
                    pause();
                    setCompanionTab("ask");
                  }}
                  className={[
                    "h-10 rounded-lg text-sm font-semibold transition-colors cursor-pointer",
                    companionTab === "ask" ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  Ask the Story
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={companionTab === "recall"}
                  onClick={handleOpenRecall}
                  className={[
                    "h-10 rounded-lg text-sm font-semibold transition-colors cursor-pointer",
                    companionTab === "recall" ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  Chapter Recall
                </button>
              </div>

              {companionTab === "ask" ? (
                <AskSheet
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
                />
              ) : (
                <RecallPanel
                  storyId={story.id}
                  storyTitle={story.title}
                  language={story.language}
                  questions={story.recallQuestions}
                  onComplete={handleRecallComplete}
                  onClose={() => setCompanionTab("ask")}
                />
              )}
            </div>
          </aside>
        </div>
      </main>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        status={queue.status}
        error={queue.error}
        hasSavedResume={queue.hasSavedResume}
        currentSpeakerName={currentSpeaker?.name ?? "Narrator"}
        askCharacterName={
          askableCharacters.find((c) => c.id === selectedCharacterId)?.name ??
          askableCharacters[0]?.name ??
          "character"
        }
        playbackRate={queue.playbackRate}
        onChangePlaybackRate={queue.setPlaybackRate}
        askBusy={askPhase === "thinking"}
        onTogglePlay={queue.togglePlay}
        onPrev={() => seekTo(queue.currentIndex - 1)}
        onNext={() => seekTo(queue.currentIndex + 1)}
        onOpenAsk={handleOpenAsk}
      />
    </div>
  );
}
