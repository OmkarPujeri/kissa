"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadSavedPosition, savePosition } from "@/lib/memory";
import type { LanguageCode } from "@/lib/schema";
import type { SegmentItem } from "@/lib/types";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

interface UseAudioQueueOptions {
  storyId: string;
  storyLanguage: LanguageCode;
  activeLanguage: LanguageCode;
  segments: SegmentItem[];
  voiceOverrides?: Record<string, string>;
  paceOverrides?: Record<string, number>;
}

function makeCacheKey(segment: SegmentItem, language: LanguageCode, speaker?: string, pace?: number): string {
  return `${segment.id}|${segment.delivery ?? "original"}|${language}|${speaker ?? ""}|${pace !== undefined ? pace.toFixed(2) : ""}`;
}

export function useAudioQueue({
  storyId,
  storyLanguage,
  activeLanguage,
  segments,
  voiceOverrides = {},
  paceOverrides = {},
}: UseAudioQueueOptions) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [lineProgress, setLineProgress] = useState(100);

  // Single reused HTMLAudioElement so iPhone Safari stays unlocked after the first tap.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlCacheRef = useRef<Map<string, string>>(new Map());
  const inFlight = useRef(new Map<string, Promise<string>>());
  const prefetchedRef = useRef<Set<string>>(new Set());
  const pauseTimerRef = useRef<number | null>(null);
  const playTokenRef = useRef(0);
  const currentIndexRef = useRef(0);
  const playbackRateRef = useRef(1);
  const segmentsRef = useRef(segments);
  const activeLanguageRef = useRef(activeLanguage);
  const voiceOverridesRef = useRef(voiceOverrides);
  const paceOverridesRef = useRef(paceOverrides);
  const playFnRef = useRef<(index: number) => Promise<void>>(async () => {});

  useEffect(() => {
    segmentsRef.current = segments;
    activeLanguageRef.current = activeLanguage;
    voiceOverridesRef.current = voiceOverrides;
    paceOverridesRef.current = paceOverrides;
    if (activeLanguage === storyLanguage) {
      for (const seg of segments) {
        if (seg.audioUrl) {
          urlCacheRef.current.set(makeCacheKey(seg, storyLanguage), seg.audioUrl);
        }
      }
    }
  }, [activeLanguage, paceOverrides, segments, storyLanguage, voiceOverrides]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    if (segments.length === 0) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = loadSavedPosition(storyId);
      if (saved > 0 && saved < segments.length) {
        setCurrentIndex(saved);
        currentIndexRef.current = saved;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storyId, segments.length]);

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const ensureAudioElement = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = "auto";
      el.playbackRate = playbackRateRef.current;
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const resolveAudioUrl = useCallback(
    async (segment: SegmentItem): Promise<string> => {
      const lang = activeLanguageRef.current;
      const speakerOverride = voiceOverridesRef.current[segment.speakerId];
      const paceOverride = paceOverridesRef.current[segment.speakerId];
      const isDefault = lang === storyLanguage && !speakerOverride && paceOverride === undefined;

      const cacheKey = makeCacheKey(segment, lang, speakerOverride, paceOverride);
      const cached = urlCacheRef.current.get(cacheKey) ?? (isDefault ? segment.audioUrl : null);
      if (cached) {
        urlCacheRef.current.set(cacheKey, cached);
        return cached;
      }

      const payload: Record<string, unknown> = { segmentId: segment.id };
      if (lang !== storyLanguage) {
        payload.language = lang;
        payload.text = segment.text;
      }
      if (segment.delivery) payload.delivery = segment.delivery;
      if (speakerOverride) payload.speaker = speakerOverride;
      if (paceOverride !== undefined) payload.pace = paceOverride;

      // Playback can catch up to an in-progress prefetch. Reuse that request.
      const pending = inFlight.current.get(cacheKey);
      if (pending) return pending;
      const request = fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as { audioUrl?: string; error?: string };
          if (!res.ok || !data.audioUrl) {
            throw new Error(data.error ?? "Could not load this line. Press play to retry.");
          }
          urlCacheRef.current.set(cacheKey, data.audioUrl);
          return data.audioUrl;
        })
        .finally(() => inFlight.current.delete(cacheKey));
      inFlight.current.set(cacheKey, request);
      return request;
    },
    [storyLanguage],
  );

  const prefetchAhead = useCallback(
    (fromIndex: number) => {
      const list = segmentsRef.current;
      const lang = activeLanguageRef.current;
      for (const offset of [1, 2]) {
        const next = list[fromIndex + offset];
        if (!next) continue;
        const key = makeCacheKey(
          next,
          lang,
          voiceOverridesRef.current[next.speakerId],
          paceOverridesRef.current[next.speakerId],
        );
        if (prefetchedRef.current.has(key)) continue;
        prefetchedRef.current.add(key);
        void resolveAudioUrl(next)
          .then((url) => fetch(url))
          .catch(() => {
            prefetchedRef.current.delete(key);
          });
      }
    },
    [resolveAudioUrl],
  );

  const playSegmentAt = useCallback(
    async (index: number, resume = false, original?: SegmentItem) => {
      const list = segmentsRef.current;
      const segment = original ?? list[index];
      if (!segment) {
        setStatus("ended");
        return;
      }

      clearPauseTimer();
      const token = ++playTokenRef.current;
      setCurrentIndex(index);
      currentIndexRef.current = index;
      setError(null);
      setStatus("loading");
      if (!resume) setLineProgress(0);
      savePosition(storyId, index);

      const audio = ensureAudioElement();
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;

      try {
        // Recovery starts in the tap handler, before the new cast has rendered.
        // Bypass the failed take and its cache key for this first line.
        const url = original?.audioUrl ?? await resolveAudioUrl(segment);
        if (token !== playTokenRef.current) return;

        if (audio.src !== new URL(url, location.href).href || audio.error) {
          setLineProgress(0);
          audio.src = url;
        } else if (!resume || audio.ended) {
          setLineProgress(0);
          audio.currentTime = 0;
        }

        audio.ontimeupdate = () => {
          if (token !== playTokenRef.current) return;
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            setLineProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
          }
        };

        audio.onended = () => {
          if (token !== playTokenRef.current) return;
          setLineProgress(100);
          const nextIdx = index + 1;
          if (nextIdx >= list.length) {
            setStatus("ended");
            savePosition(storyId, 0);
            return;
          }
          pauseTimerRef.current = window.setTimeout(() => {
            if (token !== playTokenRef.current) return;
            void playFnRef.current(nextIdx);
          }, segment.pauseAfterMs / playbackRateRef.current);
        };

        audio.onerror = () => {
          if (token !== playTokenRef.current) return;
          setStatus("error");
          setError("This line could not be played. Tap Play to try again.");
        };

        audio.playbackRate = playbackRateRef.current;
        await audio.play();
        if (token !== playTokenRef.current) return;
        setStatus("playing");
        if (!original) prefetchAhead(index);
      } catch (err) {
        if (token !== playTokenRef.current) return;
        setStatus("error");
        setError(
          err instanceof Error && !(err instanceof DOMException) && !(err instanceof TypeError)
            ? err.message
            : "Audio could not start. Tap Play to try again.",
        );
      }
    },
    [clearPauseTimer, ensureAudioElement, prefetchAhead, resolveAudioUrl, storyId],
  );

  useEffect(() => {
    playFnRef.current = playSegmentAt;
  }, [playSegmentAt]);

  const pause = useCallback(() => {
    clearPauseTimer();
    playTokenRef.current++;
    audioRef.current?.pause();
    setStatus((prev) => (prev === "playing" || prev === "loading" ? "paused" : prev));
  }, [clearPauseTimer]);

  const togglePlay = useCallback(() => {
    if (status === "playing" || status === "loading") {
      pause();
      return;
    }
    const target = status === "ended" ? 0 : currentIndexRef.current;
    void playSegmentAt(target, status === "paused");
  }, [pause, playSegmentAt, status]);

  const seekTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, segmentsRef.current.length - 1));
      void playSegmentAt(clamped);
    },
    [playSegmentAt],
  );

  const jumpTo = useCallback(
    (index: number) => {
      clearPauseTimer();
      playTokenRef.current++;
      audioRef.current?.pause();
      const clamped = Math.max(0, Math.min(index, Math.max(0, segmentsRef.current.length - 1)));
      setCurrentIndex(clamped);
      currentIndexRef.current = clamped;
      setLineProgress(100);
      setStatus("idle");
      setError(null);
      savePosition(storyId, clamped);
    },
    [clearPauseTimer, storyId],
  );

  const setPlaybackRate = useCallback((rate: number) => {
    playbackRateRef.current = rate;
    setPlaybackRateState(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, []);

  // Next.js hides cached routes with Activity. Pause both the audio and its
  // controls on hide so Back restores the same position, ready to resume.
  useLayoutEffect(() => pause, [pause]);

  return {
    currentIndex,
    status,
    error,
    playbackRate,
    lineProgress,
    setPlaybackRate,
    resolveAudioUrl,
    playSegmentAt,
    pause,
    togglePlay,
    seekTo,
    jumpTo,
  };
}
