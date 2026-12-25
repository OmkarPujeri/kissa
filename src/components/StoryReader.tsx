"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AskSheet, type AskCharacterOption, type AskPhase } from "@/components/AskSheet";
import { PlayerDock } from "@/components/PlayerDock";
import { ScriptView } from "@/components/ScriptView";
import { useAudioQueue } from "@/hooks/useAudioQueue";
import { useRecorder } from "@/hooks/useRecorder";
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

  // Askable character chips prefer non-narrator cast members first (fallback to all).
  const askableCharacters = useMemo(() => {
    const nonNarrator = characterOptions.filter((c) => c.id !== "narrator");
    return nonNarrator.length > 0 ? nonNarrator : characterOptions;
  }, [characterOptions]);

  const characterMap = useMemo(() => {
    return new Map(characterOptions.map((c) => [c.id, c]));
  }, [characterOptions]);

  // Pick the most recent non-narrator speaker up to currentIndex as the default character to ask.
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

  const replyAudioRef = useRef<HTMLAudioElement | null>(null);
  const replyAudioSrcRef = useRef<string | null>(null);
  const holdingMRef = useRef(false);
  const askTokenRef = useRef(0);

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
      // autoplay block ignored safely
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
            // user can press Replay reply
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

  const handleMicPressStart = useCallback(async () => {
    if (askPhase === "thinking" || recorder.isRecording) return;
    if (!sheetOpen) {
      setWasPlayingBeforeAsk(queue.status === "playing" || queue.status === "loading");
    }
    pause();
    stopReplyAudio();
    setSheetOpen(true);
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setAskPhase("listening");

    // Unlock reply audio element on user gesture for iPhone Safari.
    ensureReplyAudio();

    const started = await recorder.start();
    if (!started) {
      setAskPhase("idle");
    }
  }, [askPhase, ensureReplyAudio, pause, queue.status, recorder, sheetOpen, stopReplyAudio]);

  const handleMicPressEnd = useCallback(async () => {
    if (!recorder.isRecording) return;
    const blob = await recorder.stop();
    if (!blob || blob.size === 0) {
      setAskPhase("idle");
      return;
    }
    void submitAsk({ audio: blob });
  }, [recorder, submitAsk]);

  // If the 25-second countdown expires naturally while recording, auto-send.
  const prevRecordingRef = useRef(false);
  useEffect(() => {
    if (prevRecordingRef.current && !recorder.isRecording && recorder.secondsLeft === 0 && askPhase === "listening") {
      void handleMicPressEnd();
    }
    prevRecordingRef.current = recorder.isRecording;
  }, [askPhase, handleMicPressEnd, recorder.isRecording, recorder.secondsLeft]);

  const handleOpenType = useCallback(() => {
    if (!sheetOpen) {
      setWasPlayingBeforeAsk(queue.status === "playing" || queue.status === "loading");
    }
    pause();
    stopReplyAudio();
    recorder.cancel();
    setSheetOpen(true);
    setAskError(null);
    setAskPhase("idle");
  }, [pause, queue.status, recorder, sheetOpen, stopReplyAudio]);

  const handleCloseSheet = useCallback(() => {
    askTokenRef.current++;
    stopReplyAudio();
    recorder.cancel();
    setSheetOpen(false);
    setAskPhase("idle");
    setAskError(null);
    if (wasPlayingBeforeAsk) {
      setWasPlayingBeforeAsk(false);
      // Resume at the start of the interrupted line (per DESIGN.md).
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
    setAskError(null);
    setAnswer("");
    setQuestion("");
    setAskPhase("idle");
  }, [stopReplyAudio]);

  // Keyboard shortcuts: Space (play/pause), hold M (talk).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "button" || tag === "a") return;

      if (e.code === "Space" && !sheetOpen) {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "KeyM" && !e.repeat && !holdingMRef.current) {
        e.preventDefault();
        holdingMRef.current = true;
        void handleMicPressStart();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "KeyM" && holdingMRef.current) {
        holdingMRef.current = false;
        void handleMicPressEnd();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleMicPressEnd, handleMicPressStart, sheetOpen, togglePlay]);

  useEffect(() => {
    const audioElRef = replyAudioRef;
    const tokenRef = askTokenRef;
    return () => {
      tokenRef.current++;
      audioElRef.current?.pause();
    };
  }, []);

  const currentSeg = story.segments[queue.currentIndex];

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
        <ScriptView
          characters={story.characters}
          segments={story.segments}
          currentIndex={queue.currentIndex}
          isPlaying={queue.status === "playing"}
          onSelectSegment={queue.seekTo}
        />
      </main>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        status={queue.status}
        error={queue.error}
        hasSavedResume={queue.hasSavedResume}
        characters={askableCharacters}
        selectedCharacterId={selectedCharacterId}
        isRecording={recorder.isRecording}
        secondsLeft={recorder.secondsLeft}
        micDenied={recorder.micDenied}
        micError={recorder.micError}
        askBusy={askPhase === "thinking"}
        onSelectCharacter={(id) => setManualCharacterId(id)}
        onTogglePlay={queue.togglePlay}
        onPrev={() => queue.seekTo(queue.currentIndex - 1)}
        onNext={() => queue.seekTo(queue.currentIndex + 1)}
        onMicPressStart={() => void handleMicPressStart()}
        onMicPressEnd={() => void handleMicPressEnd()}
        onOpenType={handleOpenType}
      />

      <AskSheet
        open={sheetOpen}
        phase={askPhase}
        secondsLeft={recorder.secondsLeft}
        characters={askableCharacters}
        selectedCharacterId={selectedCharacterId}
        question={question}
        answer={answer}
        error={askError}
        micDenied={recorder.micDenied}
        contextMaxIdx={contextMaxIdx}
        onSelectCharacter={(id) => setManualCharacterId(id)}
        onSubmitText={(text) => void submitAsk({ text })}
        onReplayReply={handleReplayReply}
        onAskAgain={handleAskAgain}
        onClose={handleCloseSheet}
      />
    </div>
  );
}
