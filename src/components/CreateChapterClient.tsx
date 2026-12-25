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

const SCAN_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_SCAN_BYTES = 10 * 1024 * 1024;
const ALLOWED_SCAN_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

type InputMode = "paste" | "scan";

interface ScanResponse {
  text?: string;
  truncated?: boolean;
  pages?: number;
  error?: string;
}

function isAllowedScanFile(file: File): boolean {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  return ALLOWED_SCAN_TYPES.includes(mime);
}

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
  const scanInputId = useId();
  const cameraInputId = useId();

  const [mode, setMode] = useState<InputMode>("paste");
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageOption>("auto");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [chapters, setChapters] = useState<MyChapterEntry[]>([]);
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setChapters(loadMyChapters());
      if (new URLSearchParams(window.location.search).get("tab") === "scan") {
        setMode("scan");
      }
    });
  }, []);

  const handleUseSample = () => {
    setText(SAMPLE_PASSAGE);
    setError(null);
    setNotice(null);
  };

  const handleScanFile = (file: File | null) => {
    setError(null);
    if (!file) {
      setScanFile(null);
      return;
    }
    if (!isAllowedScanFile(file)) {
      setScanFile(null);
      setError("Unsupported file type. Use a JPEG, PNG, WebP photo or a PDF.");
      return;
    }
    if (file.size > MAX_SCAN_BYTES) {
      setScanFile(null);
      setError("That file is too large. Keep pages and PDFs under 10 MB.");
      return;
    }
    setScanFile(file);
  };

  const runScan = async (fileToScan: File) => {
    setError(null);
    setNotice(null);
    setScanning(true);

    try {
      const form = new FormData();
      form.append("file", fileToScan);
      if (language !== "auto") form.append("language", language);

      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as ScanResponse | null;

      if (!res.ok) {
        const message =
          data && typeof data.error === "string"
            ? data.error
            : "Could not read that page right now. Try again or paste the text instead.";
        setError(message);
        return;
      }

      const extracted = typeof data?.text === "string" ? data.text.trim() : "";
      if (!extracted) {
        setError(
          "Could not read any text from that page. Try a sharper, well-lit photo or paste the text instead.",
        );
        return;
      }

      setText(extracted);
      setMode("paste");
      setNotice(
        data?.truncated
          ? "We read your page and trimmed it to the first 4,000 characters so it fits. Review and edit below before creating your audiobook."
          : "We read your page. Review and edit the text below before creating your audiobook.",
      );
    } catch {
      setError("Network error while reading that page. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const handleExtract = async () => {
    if (!scanFile || scanning || submitting) return;
    await runScan(scanFile);
  };

  const handleTrySamplePdf = async () => {
    if (scanning || submitting) return;
    setError(null);
    setNotice(null);
    setScanning(true);

    try {
      const res = await fetch("/samples/alice-chapter-1.pdf");
      if (!res.ok) {
        setError("Could not load the sample PDF right now. Try again or paste the text instead.");
        setScanning(false);
        return;
      }
      const blob = await res.blob();
      const file = new File([blob], "alice-chapter-1.pdf", {
        type: "application/pdf",
      });
      setScanFile(file);
      await runScan(file);
    } catch {
      setError("Network error while loading the sample PDF. Please try again.");
      setScanning(false);
    }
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
          <div
            className="inline-flex rounded-full border border-border-strong bg-paper p-1"
            role="group"
            aria-label="Input method"
          >
            {(
              [
                { value: "paste", label: "Paste text" },
                { value: "scan", label: "Scan page or PDF" },
              ] as const
            ).map((opt) => {
              const selected = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  disabled={submitting || scanning}
                  onClick={() => {
                    setMode(opt.value);
                    setError(null);
                  }}
                  className={[
                    "h-9 px-4 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-60",
                    selected ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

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

          {mode === "scan" ? (
            <div className="space-y-3">
              <span className="block text-sm font-medium text-ink">Book page or PDF</span>
              <label
                htmlFor={scanInputId}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleScanFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={[
                  "flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-5 py-8 text-center cursor-pointer transition-colors",
                  dragActive
                    ? "border-ink bg-paper-elevated"
                    : "border-border-strong bg-paper hover:border-ink",
                  scanning || submitting ? "opacity-60 pointer-events-none" : "",
                ].join(" ")}
              >
                <span className="text-[15px] font-medium text-ink break-all">
                  {scanFile ? scanFile.name : "Drop a photo or PDF here"}
                </span>
                <span className="text-sm text-muted">
                  {scanFile
                    ? `${Math.max(1, Math.round(scanFile.size / 1024)).toLocaleString()} KB · tap to choose another`
                    : "or tap to choose a file. JPEG, PNG, WebP or PDF, up to 10 MB."}
                </span>
                <input
                  id={scanInputId}
                  type="file"
                  accept={SCAN_ACCEPT}
                  disabled={scanning || submitting}
                  onChange={(e) => handleScanFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
              <div className="rounded-2xl border border-border bg-paper/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center text-[11px] font-semibold uppercase tracking-[0.06em] text-brand bg-[#f9ebe7] rounded-full px-2.5 py-0.5">
                    Sample PDF ready
                  </span>
                  <p className="font-story text-[18px] leading-snug text-ink">
                    Alice in Wonderland, Chapter I
                  </p>
                  <p className="text-xs text-muted">
                    Public-domain classic typeset like a real book page (58 KB).
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href="/samples/alice-chapter-1.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-muted hover:text-ink transition-colors whitespace-nowrap"
                  >
                    View PDF
                  </a>
                  <button
                    type="button"
                    onClick={handleTrySamplePdf}
                    disabled={scanning || submitting}
                    className="h-9 px-4 rounded-full bg-accent text-accent-ink hover:bg-accent-hover text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Scan this PDF
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={!scanFile || scanning || submitting}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-accent text-accent-ink h-11 px-5 text-[15px] font-semibold hover:bg-accent-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {scanning ? (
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
                      <span>Reading page…</span>
                    </>
                  ) : (
                    "Extract text"
                  )}
                </button>
                <label
                  htmlFor={cameraInputId}
                  className={[
                    "inline-flex items-center justify-center h-11 px-4 rounded-full border border-border-strong bg-surface text-sm font-medium text-ink hover:border-ink cursor-pointer transition-colors",
                    scanning || submitting ? "opacity-60 pointer-events-none" : "",
                  ].join(" ")}
                >
                  Take a photo
                  <input
                    id={cameraInputId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    disabled={scanning || submitting}
                    onChange={(e) => handleScanFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="text-xs text-muted">
                Your upload is sent to Sarvam for reading and is not stored by Kissa.
              </p>
            </div>
          ) : (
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
          )}

          {notice ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-border bg-paper px-4 py-3 text-sm text-muted"
            >
              {notice}
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger"
            >
              {error}
            </div>
          ) : null}

          {mode === "paste" ? (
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
          ) : null}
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
