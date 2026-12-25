"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_RECORDING_SECONDS = 25;

const MIME_TYPE_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/mp4;codecs=mp4a.40.2",
] as const;

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  if (typeof MediaRecorder.isTypeSupported !== "function") return undefined;
  for (const candidate of MIME_TYPE_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function getErrorName(err: unknown): string {
  if (err && typeof err === "object" && "name" in err && typeof err.name === "string") {
    return err.name;
  }
  return "";
}

export interface UseRecorderResult {
  isRecording: boolean;
  secondsLeft: number;
  micError: string | null;
  micDenied: boolean;
  start: () => Promise<boolean>;
  stop: () => Promise<Blob | null>;
  cancel: () => void;
  clearError: () => void;
}

export function useRecorder(): UseRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORDING_SECONDS);
  const [micError, setMicError] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTokenRef = useRef(0);
  const cancelledRef = useRef(false);
  const stopPromiseRef = useRef<Promise<Blob | null> | null>(null);
  const stopResolverRef = useRef<((blob: Blob | null) => void) | null>(null);
  const lastBlobRef = useRef<Blob | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStreamTracks = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const finishStop = useCallback(
    (blob: Blob | null) => {
      clearTimer();
      stopStreamTracks();
      recorderRef.current = null;
      chunksRef.current = [];
      setIsRecording(false);

      const resolve = stopResolverRef.current;
      stopResolverRef.current = null;
      stopPromiseRef.current = null;
      if (resolve) {
        resolve(blob);
      }
    },
    [clearTimer, stopStreamTracks],
  );

  const stopActiveRecorder = useCallback((): Promise<Blob | null> => {
    if (stopPromiseRef.current) {
      return stopPromiseRef.current;
    }

    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      clearTimer();
      stopStreamTracks();
      setIsRecording(false);
      const pending = lastBlobRef.current;
      lastBlobRef.current = null;
      return Promise.resolve(pending);
    }

    clearTimer();
    setIsRecording(false);

    const promise = new Promise<Blob | null>((resolve) => {
      stopResolverRef.current = resolve;
    });
    stopPromiseRef.current = promise;

    try {
      // Request any buffered chunk before stopping; stream tracks are stopped inside finishStop
      // after onstop fires so iOS Safari does not truncate the final audio buffer.
      if (typeof recorder.requestData === "function") {
        try {
          recorder.requestData();
        } catch {
          // ignore browsers that disallow requestData during stop
        }
      }
      recorder.stop();
    } catch {
      finishStop(null);
    }

    return promise;
  }, [clearTimer, finishStop, stopStreamTracks]);

  const start = useCallback(async (): Promise<boolean> => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      return true;
    }

    const token = ++startTokenRef.current;
    cancelledRef.current = false;
    lastBlobRef.current = null;
    chunksRef.current = [];
    setMicError(null);
    setMicDenied(false);
    setSecondsLeft(MAX_RECORDING_SECONDS);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicError("Microphone recording is not supported on this browser. Type your question instead.");
      return false;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (token !== startTokenRef.current) return false;
      const name = getErrorName(err);
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setMicDenied(true);
        setMicError("Mic is off. Type your question instead.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setMicError("No microphone found. Type your question instead.");
      } else {
        setMicError("Could not start the microphone. Please try again or type your question.");
      }
      return false;
    }

    if (token !== startTokenRef.current || cancelledRef.current) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      return false;
    }

    const mimeType = pickSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      setMicError("Could not start audio recording. Type your question instead.");
      return false;
    }

    streamRef.current = stream;
    recorderRef.current = recorder;

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0 && !cancelledRef.current) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      setMicError("Recording stopped unexpectedly. Please try again.");
      finishStop(null);
    };

    recorder.onstop = () => {
      if (cancelledRef.current) {
        lastBlobRef.current = null;
        finishStop(null);
        return;
      }

      const resolvedType = recorder.mimeType || mimeType || "audio/webm";
      const chunks = chunksRef.current;
      const blob = chunks.length > 0 ? new Blob(chunks, { type: resolvedType }) : null;
      const validBlob = blob && blob.size > 0 ? blob : null;

      if (!stopResolverRef.current) {
        lastBlobRef.current = validBlob;
      }
      finishStop(validBlob);
    };

    try {
      // 250ms timeslice flushes audio chunks progressively on mobile Safari / Android Chrome.
      recorder.start(250);
    } catch {
      stopStreamTracks();
      recorderRef.current = null;
      setMicError("Could not start audio recording. Please try again.");
      return false;
    }

    setIsRecording(true);
    let remaining = MAX_RECORDING_SECONDS;
    timerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        setSecondsLeft(0);
        void stopActiveRecorder();
        return;
      }
      setSecondsLeft(remaining);
    }, 1000);

    return true;
  }, [finishStop, stopActiveRecorder, stopStreamTracks]);

  const stop = useCallback(async (): Promise<Blob | null> => {
    startTokenRef.current += 1;
    const blob = await stopActiveRecorder();
    lastBlobRef.current = null;
    return blob;
  }, [stopActiveRecorder]);

  const cancel = useCallback(() => {
    startTokenRef.current += 1;
    cancelledRef.current = true;
    lastBlobRef.current = null;
    chunksRef.current = [];
    clearTimer();
    stopStreamTracks();
    setIsRecording(false);
    setSecondsLeft(MAX_RECORDING_SECONDS);

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        finishStop(null);
      }
    } else {
      finishStop(null);
    }
  }, [clearTimer, finishStop, stopStreamTracks]);

  const clearError = useCallback(() => {
    setMicError(null);
  }, []);

  useEffect(() => {
    return () => {
      startTokenRef.current += 1;
      cancelledRef.current = true;
      lastBlobRef.current = null;
      chunksRef.current = [];
      clearTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        try {
          recorder.stop();
        } catch {
          // Ignore cleanup errors on unmount.
        }
      }
      recorderRef.current = null;
      stopStreamTracks();
      const resolve = stopResolverRef.current;
      stopResolverRef.current = null;
      stopPromiseRef.current = null;
      if (resolve) {
        resolve(null);
      }
    };
  }, [clearTimer, stopStreamTracks]);

  return {
    isRecording,
    secondsLeft,
    micError,
    micDenied,
    start,
    stop,
    cancel,
    clearError,
  };
}
