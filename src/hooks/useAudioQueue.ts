"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadSavedPosition, savePosition } from "@/lib/memory";
import type { SegmentItem } from "@/lib/types";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

interface UseAudioQueueOptions {
  storyId: string;
  segments: SegmentItem[];
}

export function useAudioQueue({ storyId, segments }: UseAudioQueueOptions) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [hasSavedResume, setHasSavedResume] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);

  // Single reused HTMLAudioElement so iPhone Safari stays unlocked after the first tap.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlCacheRef = useRef<Map<string, string>>(new Map());
  const prefetchedRef = useRef<Set<string>>(new Set());
  const pauseTimerRef = useRef<number | null>(null);
  const playTokenRef = useRef(0);
  const currentIndexRef = useRef(0);
  const playbackRateRef = useRef(1);
  const segmentsRef = useRef(segments);
  const playFnRef = useRef<(index: number) => Promise<void>>(async () => {});

  useEffect(() => {
    segmentsRef.current = segments;
    for (const seg of segments) {
      if (seg.audioUrl) urlCacheRef.current.set(seg.id, seg.audioUrl);
    }
  }, [segments]);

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
        setHasSavedResume(true);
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

  const resolveAudioUrl = useCallback(async (segment: SegmentItem): Promise<string> => {
    const cached = urlCacheRef.current.get(segment.id) ?? segment.audioUrl;
    if (cached) {
      urlCacheRef.current.set(segment.id, cached);
      return cached;
    }

    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segmentId: segment.id }),
    });
    const data = (await res.json()) as { audioUrl?: string; error?: string };
    if (!res.ok || !data.audioUrl) {
      throw new Error(data.error ?? "Could not load audio for this line. Please try again.");
    }
    urlCacheRef.current.set(segment.id, data.audioUrl);
    return data.audioUrl;
  }, []);

  const prefetchAhead = useCallback(
    (fromIndex: number) => {
      const list = segmentsRef.current;
      for (const offset of [1, 2]) {
        const next = list[fromIndex + offset];
        if (!next || prefetchedRef.current.has(next.id)) continue;
        prefetchedRef.current.add(next.id);
        void resolveAudioUrl(next)
          .then((url) => fetch(url))
          .catch(() => {
            prefetchedRef.current.delete(next.id);
          });
      }
    },
    [resolveAudioUrl],
  );

  const playSegmentAt = useCallback(
    async (index: number) => {
      const list = segmentsRef.current;
      const segment = list[index];
      if (!segment) {
        setStatus("ended");
        return;
      }

      clearPauseTimer();
      const token = ++playTokenRef.current;
      setCurrentIndex(index);
      currentIndexRef.current = index;
      setHasSavedResume(false);
      setError(null);
      setStatus("loading");
      savePosition(storyId, index);

      const audio = ensureAudioElement();
      audio.onended = null;
      audio.onerror = null;

      try {
        const url = await resolveAudioUrl(segment);
        if (token !== playTokenRef.current) return;

        if (audio.src !== url) {
          audio.src = url;
        } else {
          audio.currentTime = 0;
        }

        audio.onended = () => {
          if (token !== playTokenRef.current) return;
          const nextIdx = index + 1;
          if (nextIdx >= list.length) {
            setStatus("ended");
            savePosition(storyId, 0);
            return;
          }
          pauseTimerRef.current = window.setTimeout(() => {
            if (token !== playTokenRef.current) return;
            void playFnRef.current(nextIdx);
          }, segment.pauseAfterMs);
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
        prefetchAhead(index);
      } catch (err) {
        if (token !== playTokenRef.current) return;
        setStatus("error");
        setError(
          err instanceof Error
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
    if (status === "paused" && audioRef.current?.src && !audioRef.current.ended) {
      const audio = audioRef.current;
      const idx = currentIndexRef.current;
      const token = ++playTokenRef.current;
      audio.playbackRate = playbackRateRef.current;
      setError(null);
      void audio
        .play()
        .then(() => {
          if (token !== playTokenRef.current) return;
          setStatus("playing");
          prefetchAhead(idx);
        })
        .catch(() => {
          if (token !== playTokenRef.current) return;
          void playFnRef.current(idx);
        });
      return;
    }
    const target = status === "ended" ? 0 : currentIndexRef.current;
    void playSegmentAt(target);
  }, [pause, playSegmentAt, prefetchAhead, status]);

  const seekTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, segmentsRef.current.length - 1));
      void playSegmentAt(clamped);
    },
    [playSegmentAt],
  );

  const setPlaybackRate = useCallback((rate: number) => {
    playbackRateRef.current = rate;
    setPlaybackRateState(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, []);

  useEffect(() => {
    const audioElRef = audioRef;
    const tokenRef = playTokenRef;
    return () => {
      clearPauseTimer();
      tokenRef.current++;
      audioElRef.current?.pause();
    };
  }, [clearPauseTimer]);

  return {
    currentIndex,
    status,
    error,
    hasSavedResume,
    playbackRate,
    setPlaybackRate,
    playSegmentAt,
    pause,
    togglePlay,
    seekTo,
  };
}
