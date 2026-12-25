"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import {
  loadMyChapters,
  removeMyChapter,
  saveMyChapter,
  type MyChapterEntry,
} from "@/lib/memory";
import type { LanguageCode } from "@/lib/schema";
import { languageLabel } from "@/lib/types";

type LanguageOption = "auto" | LanguageCode;

const LANGUAGE_OPTIONS: Array<{ value: LanguageOption; label: string }> = [
  { value: "auto", label: "Auto-detect" },
  { value: "hi-IN", label: "Hindi · Hinglish" },
  { value: "en-IN", label: "English" },
];

const SAMPLE_PASSAGE =
  'Rain hammered the tin roof of Dadar platform four as old clockmaker Hari opened the tall mahogany pendulum case. His granddaughter Meera held the brass flashlight steady while the midnight express roared past outside. "Look behind the iron gear, Dada," Meera whispered, pointing at a small velvet pouch wedged beside the spring. Hari lifted it out and shook a tarnished brass key into his palm. "The stationmaster said nobody had opened this door since 1968," he murmured.';

const HOW_IT_WORKS = [
  "1. Casts characters automatically",
  "2. Voices play line by line",
  "3. Adds 2 recall questions",
];

interface IngestSuccessResponse {
  storyId: string;
  title: string;
  language: LanguageCode;
  segmentCount: number;
  characterNames: string[];
}

export function CreateChapterClient() {
  const router = useRouter();
  const titleId = useId();
  const textId = useId();

  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageOption>("auto");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [chapters, setChapters] = useState<MyChapterEntry[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      setChapters(loadMyChapters());
    });
  }, []);

  const handleUseSample = () => {
    setText(SAMPLE_PASSAGE);
    setError(null);
  };

  const handleRemoveChapter = (storyId: string) => {
    removeMyChapter(storyId);
    setChapters(loadMyChapters());
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = text.trim();
    if (trimmed.length < 120) {
      setError("Paste at least 120 characters so there is enough story to voice.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          title: title.trim() || undefined,
          language,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | IngestSuccessResponse
        | { error?: string }
        | null;

      if (!res.ok) {
        const message =
          data && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not turn that chapter into audio right now. Please try again.";
        setError(message);
        setSubmitting(false);
        return;
      }

      if (!data || !("storyId" in data)) {
        setError("Unexpected response from server. Please try again.");
        setSubmitting(false);
        return;
      }

      saveMyChapter({
        storyId: data.storyId,
        title: data.title,
        language: data.language,
        segmentCount: data.segmentCount,
        characterNames: data.characterNames,
        createdAt: new Date().toISOString(),
      });
      setChapters(loadMyChapters());
      router.push(`/story/${data.storyId}`);
    } catch {
      setError("Network error while creating your chapter. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7">
        <form
          onSubmit={handleSubmit}
          className="rounded-[24px] border border-border bg-surface p-6 sm:p-8 space-y-6"
          style={{ boxShadow: "var(--shadow-card)" }}
          noValidate
        >
          <div className="space-y-2">
            <label htmlFor={titleId} className="block text-sm font-medium text-ink">
              Chapter title <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id={titleId}
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Leave blank to auto-title…"
              disabled={submitting}
              className="w-full h-11 rounded-xl border border-border-strong bg-paper px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none transition-colors disabled:opacity-60"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-ink">Language</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Language">
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = language === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={submitting}
                    onClick={() => setLanguage(opt.value)}
                    className={[
                      "h-9 px-3 sm:px-4 rounded-full border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-60",
                      selected
                        ? "bg-accent text-accent-ink border-accent"
                        : "bg-surface text-muted border-border-strong hover:text-ink",
                    ].join(" ")}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor={textId} className="block text-sm font-medium text-ink">
              Story or chapter text
            </label>
            <textarea
              id={textId}
              rows={10}
              maxLength={4000}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Paste a book chapter or short story (120 to 4,000 characters)…"
              disabled={submitting}
              className="w-full rounded-2xl border border-border-strong bg-paper px-4 py-3.5 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none transition-colors resize-y disabled:opacity-60"
            />
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <span className="text-xs text-muted tabular-nums">
                {text.length.toLocaleString()} / 4,000
              </span>
              <button
                type="button"
                onClick={handleUseSample}
                disabled={submitting}
                className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors disabled:opacity-60"
              >
                Use sample passage
              </button>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger"
            >
              {error}
            </div>
          ) : null}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-accent text-accent-ink h-12 px-6 text-[15px] font-semibold hover:bg-accent-hover transition-colors disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="opacity-90"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                    />
                  </svg>
                  <span>Casting voices and building script…</span>
                </>
              ) : (
                "Create audiobook"
              )}
            </button>
          </div>
        </form>
      </div>

      <aside className="lg:col-span-5 space-y-6">
        <section className="rounded-[24px] border border-border bg-surface p-6">
          <h2 className="font-story text-[22px] leading-snug text-ink mb-3">
            How it works
          </h2>
          <ol className="divide-y divide-border">
            {HOW_IT_WORKS.map((step) => (
              <li
                key={step}
                className="py-3 first:pt-1 last:pb-1 text-[15px] text-muted"
              >
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-[24px] border border-border bg-surface p-6">
          <h2 className="font-story text-[22px] leading-snug text-ink mb-3">
            Your chapters
          </h2>
          {chapters.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted">
              Chapters you create stay private to this browser and show up here.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {chapters.map((ch) => (
                <li
                  key={ch.storyId}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <Link href={`/story/${ch.storyId}`} className="min-w-0 flex-1 group">
                    <p className="text-[15px] font-medium text-ink group-hover:text-brand transition-colors truncate">
                      {ch.title}
                    </p>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {languageLabel(ch.language)} · {ch.segmentCount}{" "}
                      {ch.segmentCount === 1 ? "line" : "lines"}
                    </p>
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove from list"
                    onClick={() => handleRemoveChapter(ch.storyId)}
                    className="w-8 h-8 shrink-0 inline-flex items-center justify-center rounded-full text-muted hover:text-danger hover:bg-paper-elevated transition-colors text-lg leading-none"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
