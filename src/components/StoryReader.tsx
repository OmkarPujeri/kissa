"use client";

import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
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
import { AMBIENCE_SCENES, AmbienceEngine, type AmbienceScene } from "@/lib/ambience";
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
import { lineGap, type Delivery, DELIVERIES } from "@/lib/performance";
import { castVoices } from "@/lib/voices";
import { LanguageCodeSchema, type LanguageCode } from "@/lib/schema";
import { resolveCharacterColor, type SegmentItem, type StoryDetail } from "@/lib/types";

interface StoryReaderProps {
  story: StoryDetail;
  author?: string;
  coverImage?: string;
  editionLabel?: string;
}

type ReaderTheme = "paper" | "dark" | "eink";
const THEME_STORAGE_KEY = "kissa:reader-theme";

const SPEAKER_PALETTE: Record<string, { accent: string; wash: string; text: string }> = {
  ink: {
    accent: "var(--hl-narrator-accent)",
    wash: "var(--hl-narrator-bg)",
    text: "var(--hl-narrator-text)",
  },
  lion: {
    accent: "var(--hl-a-accent)",
    wash: "var(--hl-a-bg)",
    text: "var(--hl-a-text)",
  },
  rabbit: {
    accent: "var(--hl-b-accent)",
    wash: "var(--hl-b-bg)",
    text: "var(--hl-b-text)",
  },
  plum: {
    accent: "var(--hl-c-accent)",
    wash: "var(--hl-c-bg)",
    text: "var(--hl-c-text)",
  },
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
  const [largeText, setLargeText] = useState(false);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>("paper");

  // Mid-chapter language switching
  const [activeLanguage, setActiveLanguage] = useState<LanguageCode>(story.language);
  const [translatedByLang, setTranslatedByLang] = useState<
    Partial<Record<LanguageCode, Record<string, string>>>
  >({});
  const [translatingLang, setTranslatingLang] = useState<LanguageCode | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const [expressive, setExpressive] = useState(story.defaultExpressive);
  const [deliveryOverrides, setDeliveryOverrides] = useState<Record<string, Delivery>>({});
  const [voiceOverrides, setVoiceOverrides] = useState<Record<string, string>>({});
  const [paceOverrides, setPaceOverrides] = useState<Record<string, number>>({});
  const [multiPartMatch, setMultiPartMatch] = useState<{
    book: MultiPartBook;
    partIndex: number;
  } | null>(null);

  // Procedural Ambient Soundscapes
  const [ambience, setAmbience] = useState<AmbienceScene>("off");
  const ambienceRef = useRef<AmbienceEngine | null>(null);

  // "Previously on..." 15-second Spoiler-Free Catch-Up
  const [recapState, setRecapState] = useState<"idle" | "loading" | "playing" | "ready" | "error">("idle");
  const [recapText, setRecapText] = useState("");
  const [recapError, setRecapError] = useState<string | null>(null);

  const sessionHydratedRef = useRef(false);

  const cast = useMemo(() => castVoices(
    story.characters, activeLanguage, expressive, activeLanguage === story.language ? story.slug : undefined,
  ), [story.characters, activeLanguage, expressive, story.language, story.slug]);

  const activeSegments = useMemo<SegmentItem[]>(() => {
    const originalLanguage = activeLanguage === story.language;
    const textMap = translatedByLang[activeLanguage];
    return story.segments.map((seg) => {
      const delivery = expressive ? deliveryOverrides[seg.id] ?? seg.direction : undefined;
      const audioUrl = delivery ? (delivery === seg.direction ? seg.expressiveUrl : null) : seg.audioUrl;
      return {
        ...seg,
        delivery,
        text: originalLanguage ? seg.text : textMap?.[seg.id] ?? seg.text,
        audioUrl: originalLanguage ? audioUrl : null,
        pauseAfterMs: lineGap(seg.pauseAfterMs, delivery),
      };
    });
  }, [activeLanguage, deliveryOverrides, expressive, story.language, story.segments, translatedByLang]);

  const queue = useAudioQueue({
    storyId: story.id,
    storyLanguage: story.language,
    activeLanguage,
    segments: activeSegments,
    voiceOverrides,
    paceOverrides,
  });
  const recorder = useRecorder();
  const { togglePlay, pause, seekTo, jumpTo } = queue;

  const characterOptions = useMemo<AskCharacterOption[]>(() => {
    let nonNarratorIdx = 0;
    return story.characters.map((c) => {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      const palette = SPEAKER_PALETTE[color] ?? SPEAKER_PALETTE.ink;
      return {
        id: c.id,
        name: c.name,
        persona: c.persona,
        colorVar: palette.accent,
        washVar: palette.wash,
        textVar: palette.text,
      };
    });
  }, [story.characters]);

  const askableCharacters = useMemo(() => {
    const nonNarrator = characterOptions.filter((c) => c.id !== "narrator");
    return nonNarrator.length > 0 ? nonNarrator : characterOptions;
  }, [characterOptions]);

  const characterMap = useMemo(() => new Map(characterOptions.map((c) => [c.id, c])), [characterOptions]);

  const inferredCharacterId = useMemo(() => {
    for (let i = queue.currentIndex; i >= 0; i--) {
      const sid = story.segments[i]?.speakerId;
      if (sid && sid !== "narrator" && characterMap.has(sid)) return sid;
    }
    return askableCharacters[0]?.id ?? story.characters[0]?.id ?? "narrator";
  }, [askableCharacters, characterMap, queue.currentIndex, story.characters, story.segments]);

  const [manualCharacterId, setManualCharacterId] = useState<string | null>(null);
  const selectedCharacterId = manualCharacterId ?? inferredCharacterId;

  const [panel, setPanel] = useState<"ask" | "recall" | "settings" | "recap" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [questionTranslations, setQuestionTranslations] = useState<
    Partial<Record<LanguageCode, StoryDetail["recallQuestions"] | null>>
  >({});
  const questions =
    activeLanguage === story.language ? story.recallQuestions : questionTranslations[activeLanguage];

  // Only translate prompts if the listener opens recall. Grading always uses the original question ID.
  useEffect(() => {
    if (panel !== "recall" || translatingLang || questions !== undefined) return;
    const controller = new AbortController();
    async function translateQuestions() {
      try {
        const response = await fetch("/api/translate-story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storyId: story.id, targetLanguage: activeLanguage, scope: "questions" }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Question translation unavailable");
        const { segments } = (await response.json()) as { segments: Array<{ id: string; text: string }> };
        const text = new Map(segments.map((item) => [item.id, item.text]));
        const translated = story.recallQuestions.map((item) => ({
          ...item,
          question: text.get(item.id) || item.question,
        }));
        if (!controller.signal.aborted)
          setQuestionTranslations((prev) => ({ ...prev, [activeLanguage]: translated }));
      } catch {
        if (!controller.signal.aborted)
          setQuestionTranslations((prev) => ({ ...prev, [activeLanguage]: null }));
      }
    }
    void translateQuestions();
    return () => controller.abort();
  }, [panel, translatingLang, questions, activeLanguage, story.id, story.recallQuestions]);

  const [askPhase, setAskPhase] = useState<AskPhase>("idle");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askError, setAskError] = useState<string | null>(null);
  const [contextMaxIdx, setContextMaxIdx] = useState<number | null>(null);

  const [savedCard, setSavedCard] = useState<MemoryCardData | null>(null);

  const replyAudioRef = useRef<HTMLAudioElement | null>(null);
  const replyAudioSrcRef = useRef<string | null>(null);
  const askTokenRef = useRef(0);

  // Hydrate persisted reader theme, saved session, Memory Card, and URL deep-links (?line=N&lang=XX)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        setLargeText(localStorage.getItem("kissa:large-text") === "true");
        const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (storedTheme === "paper" || storedTheme === "dark" || storedTheme === "eink") {
          setReaderTheme(storedTheme);
        }
      } catch {
        // ignore storage restrictions
      }

      const params = new URLSearchParams(window.location.search);
      const lineParam = params.get("line");
      if (lineParam) {
        const parsedLine = Number.parseInt(lineParam, 10);
        if (Number.isFinite(parsedLine) && parsedLine >= 1 && story.segments.length > 0) {
          jumpTo(Math.min(story.segments.length - 1, parsedLine - 1));
          const url = new URL(window.location.href);
          url.searchParams.delete("line");
          window.history.replaceState(null, "", url);
        }
      }

      const card = loadMemoryCardForStory(story.id);
      if (card) setSavedCard(card);
      if (params.get("revisit") === "1") setPanel("recall");
      else if (params.get("ask") === "1") setPanel("ask");

      const partMatch = findMultiPartBookByStoryId(story.id);
      if (partMatch) setMultiPartMatch(partMatch);

      const savedSession = loadReaderSession(story.id);
      if (savedSession) {
        if (typeof savedSession.expressive === "boolean") setExpressive(savedSession.expressive);
        if (savedSession.deliveryOverrides) {
          setDeliveryOverrides(Object.fromEntries(
            Object.entries(savedSession.deliveryOverrides).filter(([, value]) => DELIVERIES.includes(value)),
          ));
        }
        if (
          (!params.has("lang") || params.get("lang") === savedSession.activeLanguage) &&
          savedSession.voiceOverrides
        ) {
          setVoiceOverrides(savedSession.voiceOverrides);
        }
        if (savedSession.paceOverrides && Object.keys(savedSession.paceOverrides).length > 0) {
          setPaceOverrides(savedSession.paceOverrides);
        }
      }

      const langParam = params.get("lang");
      const parsedParamLang = langParam ? LanguageCodeSchema.safeParse(langParam) : null;
      const desiredLang: LanguageCode | null = parsedParamLang?.success
        ? parsedParamLang.data
        : (savedSession?.activeLanguage ?? null);

      if (desiredLang && desiredLang !== story.language) {
        setTranslatingLang(desiredLang);
        void fetch("/api/translate-story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storyId: story.id, targetLanguage: desiredLang }),
        })
          .then(async (res) => {
            const data = (await res.json()) as {
              segments?: Array<{ id: string; text: string }>;
            };
            if (cancelled) return;
            if (res.ok && Array.isArray(data.segments)) {
              const map: Record<string, string> = {};
              for (const s of data.segments) map[s.id] = s.text;
              setTranslatedByLang((prev) => ({ ...prev, [desiredLang]: map }));
              setActiveLanguage(desiredLang);
            } else {
              setTranslateError(
                "Translation unavailable. Showing the original text. Try the language menu again.",
              );
            }
          })
          .catch(() => {
            if (!cancelled)
              setTranslateError("Could not load the translation. Try the language menu again.");
          })
          .finally(() => {
            if (!cancelled) {
              setTranslatingLang(null);
              sessionHydratedRef.current = true;
            }
          });
        return;
      }

      sessionHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [jumpTo, story.id, story.language, story.segments.length]);

  const handleThemeChange = (next: ReaderTheme) => {
    setReaderTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  // AmbienceEngine lifecycle + voice ducking + recording auto-mute
  const handleChangeAmbience = useCallback((scene: AmbienceScene) => {
    setAmbience(scene);
    if (!ambienceRef.current) {
      ambienceRef.current = new AmbienceEngine();
    }
    ambienceRef.current.setScene(scene);
  }, []);

  useEffect(() => {
    const engine = ambienceRef.current;
    if (!engine) return;
    const isVoiceActive =
      queue.status === "playing" || askPhase === "answering" || recapState === "playing";
    engine.setDucked(isVoiceActive);
    engine.setMuted(
      panel === "recall" || recorder.isRecording || askPhase === "recording" || askPhase === "starting",
    );
  }, [ambience, panel, askPhase, queue.status, recapState, recorder.isRecording]);

  useEffect(() => {
    return () => {
      ambienceRef.current?.dispose();
      ambienceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sessionHydratedRef.current || translatingLang) return;
    if (story.segments.length === 0) return;
    const hasCustomPrefs =
      expressive !== story.defaultExpressive ||
      Object.keys(deliveryOverrides).length > 0 ||
      activeLanguage !== story.language ||
      Object.keys(voiceOverrides).length > 0 ||
      Object.keys(paceOverrides).length > 0;
    const hasProgress = queue.currentIndex > 0 || queue.status === "playing" || queue.status === "paused";
    if (!hasProgress && !hasCustomPrefs && !loadReaderSession(story.id)) return;

    saveReaderSession({
      storyId: story.id,
      title: story.title,
      author,
      coverImage,
      lastSegmentIndex: queue.status === "ended" ? 0 : queue.currentIndex,
      finished: queue.status === "ended",
      totalSegments: story.segments.length,
      activeLanguage,
      voiceOverrides,
      paceOverrides,
      expressive,
      deliveryOverrides,
      updatedAt: new Date().toISOString(),
    });
  }, [
    activeLanguage,
    author,
    coverImage,
    deliveryOverrides,
    expressive,
    story.defaultExpressive,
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
      if (target === story.language || translatedByLang[target]) {
        setVoiceOverrides({});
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
        setVoiceOverrides({});
        setActiveLanguage(target);
      } catch {
        setTranslateError("Network error while switching language. Please try again.");
      } finally {
        setTranslatingLang(null);
      }
    },
    [activeLanguage, pause, stopReplyAudio, story.id, story.language, translatedByLang, translatingLang],
  );

  // "Previously on..." 15-Second Spoiler-Free Narrator Catch-Up
  const handleCatchMeUp = useCallback(async () => {
    if (recapState === "loading") return;
    pause();
    stopReplyAudio();
    const token = ++askTokenRef.current;
    setPanel("recap");
    setRecapText("");
    setRecapState("loading");
    setRecapError(null);

    const form = new FormData();
    form.append("storyId", story.id);
    form.append("index", String(queue.currentIndex));
    form.append("mode", "recap");
    form.append("language", activeLanguage);
    form.append("speaker", voiceOverrides.narrator ?? cast.narrator);
    if (paceOverrides.narrator !== undefined) {
      form.append("pace", String(paceOverrides.narrator));
    }

    try {
      const res = await fetch("/api/ask", { method: "POST", body: form });
      const data = (await res.json()) as AskResponsePayload;
      if (token !== askTokenRef.current) return;
      if (!res.ok || !data.answer) {
        setRecapState("error");
        setRecapError(data.error ?? "Could not generate a catch-up right now.");
        return;
      }

      setRecapText(data.answer);
      if (data.audioBase64) {
        const mime = data.mimeType ?? "audio/mpeg";
        const src = `data:${mime};base64,${data.audioBase64}`;
        const audio = ensureReplyAudio();
        audio.src = src;
        audio.currentTime = 0;
        audio.onended = () => setRecapState("ready");
        setRecapState("playing");
        await audio.play().catch(() => setRecapState("ready"));
      } else {
        setRecapState("ready");
      }
    } catch {
      if (token !== askTokenRef.current) return;
      setRecapState("error");
      setRecapError("Network error while generating your catch-up.");
    }
  }, [
    activeLanguage,
    ensureReplyAudio,
    paceOverrides.narrator,
    pause,
    queue.currentIndex,
    recapState,
    stopReplyAudio,
    story.id,
    voiceOverrides.narrator,
    cast.narrator,
  ]);

  // Shareable deep-link (?line=N&lang=XX)
  const handleCopyLineLink = useCallback(
    async (index: number) => {
      if (typeof window === "undefined") return;
      const url = new URL(`/story/${story.id}`, window.location.origin);
      url.searchParams.set("line", String(index + 1));
      url.searchParams.set("lang", activeLanguage);
      await navigator.clipboard.writeText(url.toString());
    },
    [activeLanguage, story.id],
  );

  const submitAsk = useCallback(
    async (input: { audio?: Blob; text?: string }) => {
      const token = ++askTokenRef.current;
      replyAudioSrcRef.current = null;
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
      form.append("speaker", voiceOverrides[selectedCharacterId] ?? cast[selectedCharacterId]);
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
      cast,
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

  useEffect(() => {
    const sheet = dialog.current;
    if (!sheet || !panel) return;
    sheet.showModal();
    return () => sheet.close();
  }, [panel]);

  const closePanel = () => {
    askTokenRef.current++;
    recorder.cancel();
    stopReplyAudio();
    setRecapState("idle");
    setPanel(null);
  };

  const handleOpenAsk = useCallback(() => {
    pause();
    recorder.clearError();
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setContextMaxIdx(null);
    setAskPhase("idle");
    setPanel("ask");
    ensureReplyAudio();
  }, [ensureReplyAudio, pause, recorder]);

  const handleOpenRecall = () => {
    pause();
    setPanel("recall");
  };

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
    const token = askTokenRef.current;
    const blob = await recorder.stop();
    if (token !== askTokenRef.current) return;
    if (!blob || blob.size === 0) {
      setAskPhase("error");
      setAskError(
        "No audio was captured. Speak clearly after tapping Start speaking, or type your question.",
      );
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
      if (
        panel ||
        translatingLang ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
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
  }, [
    panel,
    translatingLang,
    activeSegments.length,
    handleOpenAsk,
    queue.currentIndex,
    seekTo,
    togglePlay,
  ]);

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
  const canUseOriginal = queue.error && activeLanguage === story.language && currentSeg?.audioUrl &&
    (expressive || voiceOverrides[currentSeg.speakerId] || paceOverrides[currentSeg.speakerId] !== undefined);
  const canRecall = story.recallQuestions.length > 0;

  return (
    <div
      data-reader-theme={readerTheme}
      data-large-text={largeText}
      className="reading-room bg-paper text-ink"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-paper">
        <div className="site-width flex h-16 items-center justify-between gap-2">
          <Link href="/listen" aria-label="Back to library" className="text-link min-w-11">
            <ArrowLeft size={18} /> <span className="hidden sm:inline">Library</span>
          </Link>
          <h1 className="min-w-0 truncate font-story text-lg sm:text-[21px]">{story.title}</h1>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <LanguageMenu
              activeLanguage={activeLanguage}
              translatingLang={translatingLang}
              onSelectLanguage={(code) => void handleSwitchLanguage(code)}
            />
            <button
              aria-label="Reader settings"
              className="tool-button"
              onClick={() => {
                pause();
                setPanel("settings");
              }}
            >
              <SlidersHorizontal size={18} /> <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" className="reading-desk">
        {translatingLang ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center gap-2.5 rounded-[14px] border border-border bg-surface px-4 py-3 text-sm text-ink shadow-[var(--shadow-card)]"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink border-t-transparent" />
            <span>
              Adapting this chapter into{" "}
              {LANGUAGES.find((l) => l.code === translatingLang)?.label ?? translatingLang}...
            </span>
          </div>
        ) : null}

        {translateError ? (
          <div
            role="alert"
            className="mb-4 rounded-[14px] border border-danger/35 bg-surface px-4 py-3 text-sm text-danger"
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
              setMultiPartMatch((prev) => (prev ? { ...prev, book: updatedBook } : null))
            }
            onOpenRecall={handleOpenRecall}
          />
        ) : null}

        <ScriptView
          title={story.title}
          author={author ?? editionLabel}
          language={activeLanguage}
          characters={story.characters}
          segments={activeSegments}
          currentIndex={queue.currentIndex}
          isPlaying={queue.status === "playing"}
          lineProgress={queue.lineProgress}
          onSelectSegment={(i) => {
            if (translatingLang) return;
            if (i === queue.currentIndex) togglePlay();
            else seekTo(i);
          }}
          onJump={(i) => {
            if (translatingLang) return;
            if (queue.status === "playing" || queue.status === "loading") seekTo(i);
            else jumpTo(i);
          }}
          onCopyLineLink={handleCopyLineLink}
          actions={
            <>
              {queue.currentIndex >= 2 && (
                <button disabled={!!translatingLang} className="tool-button" onClick={handleCatchMeUp}>
                  Catch me up
                </button>
              )}
              {canRecall && (
                <button
                  aria-label={savedCard ? "Try recall again" : "Start chapter recall"}
                  disabled={!!translatingLang}
                  className="tool-button"
                  onClick={handleOpenRecall}
                >
                  Recall
                </button>
              )}
            </>
          }
        />
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          closePanel();
        }}
        aria-label={
          panel === "ask"
            ? "Ask a character"
            : panel === "recall"
              ? "Chapter recall"
              : panel === "recap"
                ? "Story recap"
                : "Reader settings"
        }
        className="reader-dialog"
      >
        <div className="sticky top-0 z-10 flex justify-end border-b border-border bg-surface px-3">
          <button className="tool-button" onClick={closePanel}>
            <X size={16} />
            Back to book
          </button>
        </div>
        {panel === "recap" && (
          <div className="space-y-4 p-6">
            <h2 className="font-story text-3xl">The story so far</h2>
            <p role="status" className="text-sm text-muted">
              {recapState === "loading"
                ? "Preparing your recap…"
                : recapState === "playing"
                  ? "Playing recap"
                  : recapError}
            </p>
            <p className="font-typewriter leading-loose">{recapText}</p>
          </div>
        )}
        {panel === "ask" && (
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
            onSelectCharacter={(id) => {
              handleAskAgain();
              setManualCharacterId(id);
            }}
            onStartRecording={() => void handleStartRecording()}
            onStopAndSendRecording={() => void handleStopAndSendRecording()}
            onCancelRecording={handleCancelRecording}
            onSubmitText={(text) => void submitAsk({ text })}
            onReplayReply={handleReplayReply}
            onAskAgain={handleAskAgain}
          />
        )}
        {panel === "settings" && (
          <>
            <div className="space-y-5 border-b border-border p-5">
              <h2 className="font-story text-3xl">Reader settings</h2>
              <p className="text-sm text-muted">
                Tap a passage to listen. Select words and tap the marker to save a highlight. Swipe across
                the page or use Page Up and Page Down to turn.
              </p>
              {savedCard && (
                <Link href="/cards" className="text-link">
                  View memory cards
                </Link>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">Page theme</span>
                <div role="group" aria-label="Page theme" className="flex">
                  {(["paper", "dark", "eink"] as const).map((theme) => (
                    <button
                      key={theme}
                      className="tool-button"
                      aria-pressed={readerTheme === theme}
                      onClick={() => handleThemeChange(theme)}
                    >
                      {{ paper: "Paper", dark: "Dark", eink: "E-ink" }[theme]}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex min-h-10 items-center justify-between gap-3 text-sm">
                Larger text
                <input
                  type="checkbox"
                  className="size-5 accent-accent"
                  checked={largeText}
                  onChange={(e) => {
                    setLargeText(e.target.checked);
                    try {
                      localStorage.setItem("kissa:large-text", String(e.target.checked));
                    } catch {
                      /* Session only. */
                    }
                  }}
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                Background sound
                <select
                  className="rounded-lg border border-border bg-paper p-3"
                  value={ambience}
                  onChange={(e) => handleChangeAmbience(e.target.value as AmbienceScene)}
                >
                  {AMBIENCE_SCENES.map((scene) => (
                    <option key={scene.id} value={scene.id}>
                      {scene.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <DirectorPanel
              characters={story.characters}
              cast={cast}
              expressive={expressive}
              currentIndex={queue.currentIndex}
              deliveryOverrides={deliveryOverrides}
              onChangeReading={setExpressive}
              onChangeDelivery={(id, delivery) => setDeliveryOverrides((prev) => {
                const next = { ...prev };
                if (delivery) next[id] = delivery;
                else delete next[id];
                return next;
              })}
              resolveLine={queue.resolveAudioUrl}
              segments={activeSegments}
              activeLanguage={activeLanguage}
              voiceOverrides={voiceOverrides}
              paceOverrides={paceOverrides}
              onChangeVoice={(charId, voiceId) =>
                setVoiceOverrides((prev) => ({ ...prev, [charId]: voiceId }))
              }
              onChangePace={(charId, pace) => setPaceOverrides((prev) => ({ ...prev, [charId]: pace }))}
              onResetAll={() => {
                setVoiceOverrides({});
                setPaceOverrides({});
                setDeliveryOverrides({});
              }}
            />
          </>
        )}
        {panel === "recall" &&
          (translatingLang || questions === undefined ? (
            <p className="p-5 text-muted" role="status">
              Translating questions…
            </p>
          ) : (
            <>
              {questions === null && (
                <p className="px-5 pt-4 text-sm text-muted">
                  Translation unavailable. You can answer the original questions in your chosen language.
                </p>
              )}
              <RecallPanel
                storyId={story.id}
                storyTitle={story.title}
                language={activeLanguage}
                narrator={voiceOverrides.narrator ?? cast.narrator}
                questions={questions ?? story.recallQuestions}
                onComplete={handleRecallComplete}
                onClose={closePanel}
              />
            </>
          ))}
      </dialog>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        status={queue.status}
        error={queue.error}
        originalRecording={canUseOriginal ? {
          resetsCast: Object.keys(voiceOverrides).length > 0 || Object.keys(paceOverrides).length > 0,
          play: () => {
            setExpressive(false);
            setVoiceOverrides({});
            setPaceOverrides({});
            void queue.playSegmentAt(queue.currentIndex, false, currentSeg);
          },
        } : undefined}
        lineProgress={queue.lineProgress}
        disabled={!!translatingLang || activeSegments.length === 0}
        onAsk={handleOpenAsk}
        onRecall={canRecall && !savedCard ? handleOpenRecall : undefined}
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
