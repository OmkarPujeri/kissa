"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { languageLabel } from "@/lib/languages";
import {
  clearReaderSession,
  loadRecentSessions,
  type ReaderSession,
} from "@/lib/memory";

export function ContinueListeningBar() {
  const [session, setSession] = useState<ReaderSession | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const recent = loadRecentSessions(12).filter(s => !s.finished);
      setSession(recent[0] ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!session) return null;

  const total = Math.max(1, session.totalSegments);
  const currentLine = Math.min(total, session.lastSegmentIndex + 1);
  const pct = Math.min(100, Math.max(4, Math.round((currentLine / total) * 100)));

  const handleDismiss = () => {
    clearReaderSession(session.storyId);
    const next = loadRecentSessions(12).filter(s => !s.finished);
    setSession(next[0] ?? null);
  };

  return (
    <section
      aria-label="Continue listening"
      className="rounded-[20px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {session.coverImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={session.coverImage}
              alt={session.title}
              className="h-16 w-11 shrink-0 rounded-[4px] border border-border object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-16 w-11 shrink-0 items-center justify-center rounded-[4px] border border-border bg-paper-elevated font-story text-lg text-ink">
              {session.title.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-muted">
                Continue listening
              </span>
              <span className="rounded-full bg-paper-elevated px-2.5 py-0.5 text-[11px] font-medium text-muted">
                {languageLabel(session.activeLanguage)}
              </span>
            </div>

            <p className="truncate font-story text-[20px] leading-tight text-ink">
              {session.title}
              {session.author ? (
                <span className="font-sans text-sm font-normal text-muted">
                  {" "}
                  · {session.author}
                </span>
              ) : null}
            </p>

            <div className="flex items-center gap-3">
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-paper-elevated sm:w-44">
                <div
                  className="h-full rounded-full bg-ink transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-mono text-[11.5px] text-ink-muted tabular-nums">
                Line {currentLine} of {total} ({pct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/story/${session.storyId}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
          >
            <span>Resume</span>
            <span aria-hidden="true">→</span>
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss continue listening"
            title="Dismiss"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border text-muted transition-colors hover:bg-paper-elevated hover:text-ink"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
