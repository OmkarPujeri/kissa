"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AskSheet, type AskCharacterOption, type AskPhase } from "@/components/AskSheet";
import { BookPartsBar } from "@/components/BookPartsBar";
import { DirectorPanel } from "@/components/DirectorPanel";
import { LanguageMenu } from "@/components/LanguageMenu";
import { PlayerDock } from "@/components/PlayerDock";
import { RecallPanel } from "@/components/RecallPanel";
import { ScriptView } from "@/components/ScriptView";
import { useAudioQueue } from "@/hooks/useAudioQueue";
import { useRecorder } from "@/hooks/useRecorder";
import { LANGUAGES } from "@/lib/languages";
import {
  findMultiPartBookByStoryId,
  loadMemoryCardForStory,
  loadReaderSession,
  recordReadingActivity,
  saveMemoryCard,
  saveReaderSession,
  type MemoryCardData,
  type MultiPartBook,
} from "@/lib/memory";
import type { LanguageCode } from "@/lib/schema";
import { resolveCharacterColor, type SegmentItem, type StoryDetail } from "@/lib/types";

interface StoryReaderProps {
  story: StoryDetail;
  author?: string;
  coverImage?: string;
  editionLabel?: string;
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

export function StoryReader({ story, author, coverImage, editionLabel }: StoryReaderProps) {
  // Phase 8: Mid-chapter language switching state (cached per language in-session)
  const [activeLanguage, setActiveLanguage] = useState<LanguageCode>(story.language);
  const [translatedByLang, setTranslatedByLang] = useState<
    Partial<Record<LanguageCode, Record<string, string>>>
  >({});
  const [translatingLang, setTranslatingLang] = useState<LanguageCode | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  // Phase 9: Voice & Pace Director overrides
  const [voiceOverrides, setVoiceOverrides] = useState<Record<string, string>>({});
  const [paceOverrides, setPaceOverrides] = useState<Record<string, number>>({});
  const [spoilerLockEnabled, setSpoilerLockEnabled] = useState(true);
  const [multiPartMatch, setMultiPartMatch] = useState<{
    book: MultiPartBook;
    partIndex: number;
  } | null>(null);
  const sessionHydratedRef = useRef(false);

  const activeSegments = useMemo<SegmentItem[]>(() => {
    if (activeLanguage === story.language) return story.segments;
    const textMap = translatedByLang[activeLanguage];
    if (!textMap) return story.segments;
    return story.segments.map((seg) => ({
      ...seg,
      text: textMap[seg.id] ?? seg.text,
      audioUrl: null,
    }));
  }, [activeLanguage, story.language, story.segments, translatedByLang]);

  const queue = useAudioQueue({
    storyId: story.id,
    storyLanguage: story.language,
    activeLanguage,
    segments: activeSegments,
    voiceOverrides,
    paceOverrides,
  });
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

  const [companionTab, setCompanionTab] = useState<"ask" | "recall" | "director">("ask");
  const [mobileView, setMobileView] = useState<"story" | "companion">("story");
  const [askFocusTrigger, setAskFocusTrigger] = useState(0);

  const [askPhase, setAskPhase] = useState<AskPhase>("idle");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askError, setAskError] = useState<string | null>(null);
  const [contextMaxIdx, setContextMaxIdx] = useState<number | null>(null);

  const [savedCard, setSavedCard] = useState<MemoryCardData | null>(null);
  const [showRevisitPrompt, setShowRevisitPrompt] = useState(false);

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
      const partMatch = findMultiPartBookByStoryId(story.id);
      if (partMatch) setMultiPartMatch(partMatch);

      const savedSession = loadReaderSession(story.id);
      if (savedSession) {
        if (savedSession.voiceOverrides && Object.keys(savedSession.voiceOverrides).length > 0) {
          setVoiceOverrides(savedSession.voiceOverrides);
        }
        if (savedSession.paceOverrides && Object.keys(savedSession.paceOverrides).length > 0) {
          setPaceOverrides(savedSession.paceOverrides);
        }
        if (savedSession.activeLanguage && savedSession.activeLanguage !== story.language) {
          const targetLang = savedSession.activeLanguage;
          setTranslatingLang(targetLang);
          void fetch("/api/translate-story", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ storyId: story.id, targetLanguage: targetLang }),
          })
            .then(async (res) => {
              const data = (await res.json()) as {
                segments?: Array<{ id: string; text: string }>;
              };
              if (!cancelled && res.ok && Array.isArray(data.segments)) {
                const map: Record<string, string> = {};
                for (const s of data.segments) map[s.id] = s.text;
                setTranslatedByLang((prev) => ({ ...prev, [targetLang]: map }));
                setActiveLanguage(targetLang);
              }
            })
            .catch(() => {
              // Keep default story language on transient error
            })
            .finally(() => {
              if (!cancelled) {
                setTranslatingLang(null);
                sessionHydratedRef.current = true;
              }
            });
          return;
        }
      }
      sessionHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [story.id, story.language]);

  useEffect(() => {
    if (!sessionHydratedRef.current || translatingLang) return;
    if (story.segments.length === 0) return;
    const hasCustomPrefs =
      activeLanguage !== story.language ||
      Object.keys(voiceOverrides).length > 0 ||
      Object.keys(paceOverrides).length > 0;
    const hasProgress = queue.currentIndex > 0 || queue.status === "playing" || queue.status === "paused";
    if (!hasProgress && !hasCustomPrefs) return;

    saveReaderSession({
      storyId: story.id,
      title: story.title,
      author,
      coverImage,
      lastSegmentIndex: queue.currentIndex,
      totalSegments: story.segments.length,
      activeLanguage,
      voiceOverrides,
      paceOverrides,
      updatedAt: new Date().toISOString(),
    });
  }, [
    activeLanguage,
    author,
    coverImage,
    paceOverrides,
    queue.currentIndex,
    queue.status,
    story.id,
    story.language,
    story.segments.length,
    story.title,
    translatingLang,
    voiceOverrides,
  ]);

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
    audio.src = activeLanguage === "en-IN" ? "/fillers/en-IN.mp3" : "/fillers/hi-IN.mp3";
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  }, [activeLanguage, ensureReplyAudio]);

  const handleSwitchLanguage = useCallback(
    async (target: LanguageCode) => {
      if (target === activeLanguage || translatingLang) return;
      pause();
      stopReplyAudio();
      setTranslateError(null);
      // Clear per-character voice overrides when switching languages since personas are language-specific
      setVoiceOverrides({});

      if (target === story.language || translatedByLang[target]) {
        setActiveLanguage(target);
        return;
      }

      setTranslatingLang(target);
      try {
        const res = await fetch("/api/translate-story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storyId: story.id, targetLanguage: target }),
        });
        const data = (await res.json()) as {
          segments?: Array<{ id: string; text: string }>;
          error?: string;
        };
        if (!res.ok || !Array.isArray(data.segments)) {
          setTranslateError(data.error ?? "Could not switch language right now.");
          return;
        }
        const map: Record<string, string> = {};
        for (const s of data.segments) map[s.id] = s.text;
        setTranslatedByLang((prev) => ({ ...prev, [target]: map }));
        setActiveLanguage(target);
      } catch {
        setTranslateError("Network error while switching language. Please try again.");
      } finally {
        setTranslatingLang(null);
      }
    },
    [activeLanguage, pause, stopReplyAudio, story.id, story.language, translatedByLang, translatingLang],
  );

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
      form.append("language", activeLanguage);
      if (voiceOverrides[selectedCharacterId]) {
        form.append("speaker", voiceOverrides[selectedCharacterId]);
      }
      if (paceOverrides[selectedCharacterId] !== undefined) {
        form.append("pace", String(paceOverrides[selectedCharacterId]));
      }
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
    [
      activeLanguage,
      ensureReplyAudio,
      paceOverrides,
      playFiller,
      queue.currentIndex,
      selectedCharacterId,
      stopReplyAudio,
      story.id,
      voiceOverrides,
    ],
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
    setAskFocusTrigger((n) => n + 1);
    scrollToTopOnMobile();
    ensureReplyAudio();
  }, [ensureReplyAudio, pause, recorder, scrollToTopOnMobile, stopReplyAudio]);

  const handleOpenRecall = useCallback(() => {
    pause();
    stopReplyAudio();
    recorder.cancel();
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        tag === "button" ||
        tag === "a" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        if (queue.currentIndex > 0) seekTo(queue.currentIndex - 1);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        if (queue.currentIndex < activeSegments.length - 1) seekTo(queue.currentIndex + 1);
      } else if ((e.code === "KeyM" || e.code === "KeyA") && !e.repeat) {
        e.preventDefault();
        handleOpenAsk();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSegments.length, handleOpenAsk, queue.currentIndex, seekTo, togglePlay]);

  useEffect(() => {
    const audioElRef = replyAudioRef;
    const tokenRef = askTokenRef;
    return () => {
      tokenRef.current++;
      audioElRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (queue.status === "ended") {
      recordReadingActivity(story.id);
    }
  }, [queue.status, story.id]);

  const currentSeg = story.segments[queue.currentIndex];
  const currentSpeaker = characterMap.get(currentSeg?.speakerId ?? "");
  const revisitPoint = savedCard?.missed[0] ?? story.recallQuestions[0]?.question ?? null;
  const leadCharacter = askableCharacters[0];

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          {/* Left: Clean Apple-style Back to Library */}
          <Link
            href="/listen"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 pr-1 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="hidden sm:inline">Library</span>
          </Link>

          {/* Center: Quiet book title + author */}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="truncate font-story text-[18px] leading-tight text-ink sm:text-[21px]">
              {story.title}
            </h1>
            <p className="truncate text-xs text-muted">
              {author ?? "Kissa Library"}
              {editionLabel ? ` · ${editionLabel}` : ""}
            </p>
          </div>

          {/* Right: Uncluttered toolbar with Apple Translate menu + ONLY the active speaker pill */}
          <div className="flex shrink-0 items-center gap-2">
            <LanguageMenu
              activeLanguage={activeLanguage}
              translatingLang={translatingLang}
              onSelectLanguage={(code) => void handleSwitchLanguage(code)}
            />

            {currentSpeaker ? (
              <span
                title={`Currently speaking: ${currentSpeaker.name}`}
                aria-label={`Currently speaking: ${currentSpeaker.name}`}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-accent/55 bg-accent-soft pl-1.5 pr-3 text-xs font-medium text-ink"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: currentSpeaker.avatarBg,
                    color: currentSpeaker.avatarText,
                  }}
                >
                  {currentSpeaker.name.slice(0, 1)}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {currentSpeaker.name}
                </span>
                {queue.status === "playing" ? (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
                  />
                ) : null}
              </span>
            ) : null}
          </div>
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

            {translatingLang ? (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink"
              >
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                <span>
                  Adapting this chapter into{" "}
                  {LANGUAGES.find((l) => l.code === translatingLang)?.label ?? translatingLang}...
                </span>
              </div>
            ) : null}

            {translateError ? (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                {translateError}
              </div>
            ) : null}

            {multiPartMatch ? (
              <BookPartsBar
                book={multiPartMatch.book}
                currentPartIndex={multiPartMatch.partIndex}
                currentStoryEnded={queue.status === "ended"}
                onBookUpdated={(updatedBook) =>
                  setMultiPartMatch((prev) =>
                    prev ? { ...prev, book: updatedBook } : null,
                  )
                }
                onOpenRecall={handleOpenRecall}
              />
            ) : null}

            <ScriptView
              characters={story.characters}
              segments={activeSegments}
              currentIndex={queue.currentIndex}
              isPlaying={queue.status === "playing"}
              spoilerLockEnabled={spoilerLockEnabled}
              onToggleSpoilerLock={() => setSpoilerLockEnabled((v) => !v)}
              onSelectSegment={queue.seekTo}
            />

            {story.recallQuestions.length > 0 ? (
              <section
                aria-label="Finish and remember"
                className={[
                  "mt-5 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center",
                  queue.status === "ended"
                    ? "border-accent/55 bg-accent-soft"
                    : "border-border bg-surface/65",
                ].join(" ")}
              >
                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    {queue.status === "ended"
                      ? "Part finished · Keep your 2027 streak"
                      : "Next step in your reading loop"}
                  </p>
                  <p className="font-story text-[21px] leading-snug text-ink">
                    {savedCard
                      ? "Memory Card saved. Want to revisit or test your recall?"
                      : "Answer 2 spoken recall prompts to save a Memory Card."}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenRecall}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-accent px-5 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                  >
                    {savedCard ? "Redo Spoken Recall" : "Start Spoken Recall"}
                  </button>
                  {savedCard ? (
                    <Link
                      href="/cards"
                      className="inline-flex h-10 items-center justify-center rounded-full border border-border-strong bg-paper px-4 text-xs font-medium text-ink transition-colors hover:border-ink/40"
                    >
                      View Cards
                    </Link>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>

          <aside className={mobileView === "companion" ? "block" : "hidden lg:block lg:sticky lg:top-24"}>
            <div
              className="overflow-hidden rounded-lg border border-border-strong bg-surface"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="grid grid-cols-3 gap-1 border-b border-border bg-paper/75 p-1.5" role="tablist" aria-label="Companion panel">
                <button
                  type="button"
                  role="tab"
                  aria-selected={companionTab === "ask"}
                  onClick={() => {
                    pause();
                    setCompanionTab("ask");
                  }}
                  className={[
                    "h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]",
                    companionTab === "ask" ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  Ask Story
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={companionTab === "director"}
                  onClick={() => {
                    pause();
                    setCompanionTab("director");
                  }}
                  className={[
                    "h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]",
                    companionTab === "director" ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  Director
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={companionTab === "recall"}
                  onClick={handleOpenRecall}
                  className={[
                    "h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]",
                    companionTab === "recall" ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  Recall
                </button>
              </div>

              {companionTab === "ask" ? (
                <AskSheet
                  phase={askPhase}
                  secondsLeft={recorder.secondsLeft}
                  currentLineNumber={queue.currentIndex + 1}
                  totalLines={activeSegments.length}
                  characters={askableCharacters}
                  selectedCharacterId={selectedCharacterId}
                  question={question}
                  answer={answer}
                  error={askError}
                  micDenied={recorder.micDenied}
                  micError={recorder.micError}
                  contextMaxIdx={contextMaxIdx}
                  focusTrigger={askFocusTrigger}
                  onSelectCharacter={(id) => setManualCharacterId(id)}
                  onStartRecording={() => void handleStartRecording()}
                  onStopAndSendRecording={() => void handleStopAndSendRecording()}
                  onCancelRecording={handleCancelRecording}
                  onSubmitText={(text) => void submitAsk({ text })}
                  onReplayReply={handleReplayReply}
                  onAskAgain={handleAskAgain}
                />
              ) : companionTab === "director" ? (
                <DirectorPanel
                  characters={story.characters}
                  segments={activeSegments}
                  activeLanguage={activeLanguage}
                  voiceOverrides={voiceOverrides}
                  paceOverrides={paceOverrides}
                  onChangeVoice={(charId, voiceId) =>
                    setVoiceOverrides((prev) => ({ ...prev, [charId]: voiceId }))
                  }
                  onChangePace={(charId, pace) =>
                    setPaceOverrides((prev) => ({ ...prev, [charId]: pace }))
                  }
                  onResetAll={() => {
                    setVoiceOverrides({});
                    setPaceOverrides({});
                  }}
                />
              ) : (
                <RecallPanel
                  storyId={story.id}
                  storyTitle={story.title}
                  language={activeLanguage}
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
        playbackRate={queue.playbackRate}
        onChangePlaybackRate={queue.setPlaybackRate}
        onTogglePlay={queue.togglePlay}
        onPrev={() => seekTo(queue.currentIndex - 1)}
        onNext={() => seekTo(queue.currentIndex + 1)}
      />
    </div>
  );
}
