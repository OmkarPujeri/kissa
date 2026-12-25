"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  GenerationStepper,
  LanguageCardGrid,
  SourceModeTabs,
  StepHeading,
  type SourceMode,
} from "@/components/CreateWizardParts";
import { ProWaitlistCard } from "@/components/ProWaitlistCard";
import { MAX_BOOK_CHARS, splitBookIntoParts } from "@/lib/bookParts";
import { languageLabel } from "@/lib/languages";
import {
  loadMyChapters,
  removeMultiPartBook,
  removeMyChapter,
  saveMultiPartBook,
  saveMyChapter,
  type MyChapterEntry,
} from "@/lib/memory";
import type { Character, LanguageCode } from "@/lib/schema";

const SCAN_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
const MAX_SCAN_BYTES = 10 * 1024 * 1024;
const ALLOWED_SCAN_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

interface ScanResponse {
  text?: string;
  truncated?: boolean;
  pages?: number;
  error?: string;
}

interface IngestSuccessResponse {
  storyId: string;
  title: string;
  language: LanguageCode;
  segmentCount: number;
  characterNames: string[];
  characters: Character[];
}

function isAllowedScanFile(file: File): boolean {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  return ALLOWED_SCAN_TYPES.includes(mime);
}

export function CreateChapterClient() {
  const router = useRouter();
  const titleId = useId();
  const textId = useId();
  const extractedId = useId();
  const fileInputId = useId();
  const progressTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<SourceMode>("pdf");
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(-1);
  const [chapters, setChapters] = useState<MyChapterEntry[]>([]);
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const busy = submitting || scanning;

  const bookParts = useMemo(() => splitBookIntoParts(text), [text]);
  const isMultiPart = bookParts.length > 1;

  useEffect(() => {
    queueMicrotask(() => {
      setChapters(loadMyChapters());
      if (new URLSearchParams(window.location.search).get("tab") === "scan") {
        setMode("pdf");
      }
    });
    return () => {
      if (progressTimerRef.current !== null) window.clearTimeout(progressTimerRef.current);
    };
  }, []);

  const handleScanFile = (file: File | null) => {
    setError(null);
    setNotice(null);
    if (!file) {
      setScanFile(null);
      return;
    }
    if (!isAllowedScanFile(file)) {
      setScanFile(null);
      setError("Unsupported file type. Use a PDF, JPEG, PNG, or WebP page.");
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
    setProgress(0);
    try {
      const form = new FormData();
      form.append("file", fileToScan);
      form.append("language", language);
      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as ScanResponse | null;

      if (!res.ok) {
        setError(
          data && typeof data.error === "string"
            ? data.error
            : "Could not read that file right now. Try again or paste the text instead.",
        );
        return;
      }

      const extracted = typeof data?.text === "string" ? data.text.trim() : "";
      if (!extracted) {
        setError("Could not read any text from that file. Try a sharper photo or paste the text instead.");
        return;
      }

      setText(extracted);
      const splitCount = splitBookIntoParts(extracted).length;
      const pagesLabel = data?.pages && data.pages > 1 ? `${data.pages} pages` : "your page";
      if (splitCount > 1) {
        setNotice(
          data?.truncated
            ? `Read ${pagesLabel} (capped at ${MAX_BOOK_CHARS.toLocaleString()} chars) and split it into ${splitCount} parts. Part 1 generates now; later parts generate automatically with the same cast when you reach them.`
            : `Read ${pagesLabel} and split it into ${splitCount} parts. Part 1 generates now; Parts 2–${splitCount} generate on demand with the same cast when you reach them.`,
        );
      } else {
        setNotice(`We read ${pagesLabel}. Review the extracted text before generating.`);
      }
    } catch {
      setError("Network error while reading that file. Please try again.");
    } finally {
      setScanning(false);
      setProgress(-1);
    }
  };

  const handleTrySamplePdf = async () => {
    if (busy) return;
    setError(null);
    setNotice(null);
    setScanning(true);
    setProgress(0);
    try {
      const res = await fetch("/samples/alice-chapter-1.pdf");
      if (!res.ok) {
        setError("Could not load the sample PDF right now. Try again or paste the text instead.");
        return;
      }
      const blob = await res.blob();
      const file = new File([blob], "alice-chapter-1.pdf", { type: "application/pdf" });
      setScanFile(file);
      await runScan(file);
    } catch {
      setError("Network error while loading the sample PDF. Please try again.");
    } finally {
      setScanning(false);
      setProgress(-1);
    }
  };

  const handleRemoveChapter = (chapter: MyChapterEntry) => {
    removeMyChapter(chapter.storyId);
    if (chapter.bookId) removeMultiPartBook(chapter.bookId);
    setChapters(loadMyChapters());
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;

    const trimmed = text.trim();
    if (!trimmed) {
      setError(
        mode === "paste"
          ? "Paste a book, chapter, or short story first."
          : "Extract the text from your source first, then generate the audiobook.",
      );
      return;
    }
    if (trimmed.length < 120) {
      setError("Add at least 120 characters so there is enough story to voice.");
      return;
    }

    const parts = splitBookIntoParts(trimmed);
    const firstPart = parts[0];
    if (!firstPart) {
      setError("Could not split that text into readable parts.");
      return;
    }

    setError(null);
    setNotice(null);
    setSubmitting(true);
    setProgress(1);
    progressTimerRef.current = window.setTimeout(() => setProgress(2), 1800);

    const baseTitle = title.trim();
    const part1Title =
      parts.length > 1
        ? baseTitle
          ? `${baseTitle} (${firstPart.label})`
          : undefined
        : baseTitle || undefined;

    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: firstPart.text,
          title: part1Title,
          language,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | IngestSuccessResponse
        | { error?: string }
        | null;

      if (!res.ok || !data || !("storyId" in data)) {
        setError(
          data && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not turn that chapter into audio right now. Please try again.",
        );
        setSubmitting(false);
        setProgress(-1);
        return;
      }

      if (progressTimerRef.current !== null) window.clearTimeout(progressTimerRef.current);
      setProgress(3);

      const resolvedBookTitle = baseTitle || data.title.replace(/\s*\(Part\s+1\)$/i, "").trim();
      const bookId = parts.length > 1 ? `book-${data.storyId}` : undefined;

      if (parts.length > 1 && bookId) {
        saveMultiPartBook({
          bookId,
          title: resolvedBookTitle,
          language: data.language,
          characters: Array.isArray(data.characters) ? data.characters : [],
          parts: parts.map((p, idx) => ({
            index: idx,
            label: p.label,
            text: idx === 0 ? "" : p.text,
            storyId: idx === 0 ? data.storyId : null,
            segmentCount: idx === 0 ? data.segmentCount : null,
          })),
          createdAt: new Date().toISOString(),
        });
      }

      saveMyChapter({
        storyId: data.storyId,
        title: parts.length > 1 ? resolvedBookTitle : data.title,
        language: data.language,
        segmentCount: data.segmentCount,
        characterNames: data.characterNames,
        createdAt: new Date().toISOString(),
        bookId,
        partCount: parts.length > 1 ? parts.length : undefined,
      });
      setChapters(loadMyChapters());
      window.setTimeout(() => router.push(`/story/${data.storyId}`), 500);
    } catch {
      setError("Network error while creating your audiobook. Please try again.");
      setSubmitting(false);
      setProgress(-1);
    }
  };

  const showExtractedEditor = mode !== "paste" && text.length > 0;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-8 rounded-lg border border-border-strong bg-surface p-5 sm:p-7 lg:col-span-8"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <section aria-labelledby="step-source">
          <StepHeading
            id="step-source"
            number="01"
            title="Source material"
            hint="Upload a full-length PDF (split into parts automatically), paste text, or try the sample."
          />
          <SourceModeTabs mode={mode} onChange={(next) => { setMode(next); setError(null); }} disabled={busy} />

          <div className="mt-4 space-y-3">
            {mode === "pdf" ? (
              <>
                <label
                  htmlFor={fileInputId}
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleScanFile(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={[
                    "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-5 py-9 text-center transition-colors",
                    dragActive ? "border-ink bg-paper-elevated" : "border-border-strong bg-paper hover:border-ink",
                    busy ? "pointer-events-none opacity-60" : "",
                  ].join(" ")}
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-ink">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                      <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
                    </svg>
                  </span>
                  <span className="text-[15px] font-semibold text-ink break-all">
                    {scanFile ? scanFile.name : "Drop a multi-page PDF or page photo here"}
                  </span>
                  <span className="text-sm text-muted">
                    {scanFile
                      ? `${Math.max(1, Math.round(scanFile.size / 1024)).toLocaleString()} KB · tap to choose another`
                      : "or tap to choose a file. Multi-page PDFs split into parts with one consistent cast (up to 10 MB)."}
                  </span>
                  <input
                    id={fileInputId}
                    type="file"
                    accept={SCAN_ACCEPT}
                    disabled={busy}
                    onChange={(e) => handleScanFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => { if (scanFile) void runScan(scanFile); }}
                    disabled={!scanFile || busy}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    {scanning ? "Reading your file..." : "Extract text"}
                  </button>
                  <span className="text-xs text-muted">
                    Long PDFs are split into parts automatically. Only Part 1 is generated up front.
                  </span>
                </div>
              </>
            ) : null}

            {mode === "sample" ? (
              <div className="flex flex-col gap-4 rounded-lg border border-border bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <span className="mono-label text-accent">Sample PDF ready</span>
                  <p className="font-story text-[22px] leading-tight text-ink">Alice in Wonderland, Chapter I</p>
                  <p className="text-sm text-muted">Public-domain classic typeset like a real book page (58 KB).</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <a
                    href="/samples/alice-chapter-1.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-muted underline underline-offset-4 hover:text-ink"
                  >
                    View PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleTrySamplePdf()}
                    disabled={busy}
                    className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                  >
                    {scanning ? "Reading sample..." : "Load sample chapter"}
                  </button>
                </div>
              </div>
            ) : null}

            {mode === "paste" ? (
              <div>
                <label htmlFor={textId} className="mb-1.5 block text-sm font-medium text-ink">
                  Book or chapter text
                </label>
                <textarea
                  id={textId}
                  rows={9}
                  maxLength={MAX_BOOK_CHARS}
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
                  placeholder="Paste a chapter or a full multi-part story (up to 48,000 characters — automatically split into parts with the same cast)..."
                  disabled={busy}
                  className="w-full resize-y rounded-lg border border-border-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted tabular-nums">
                  <span>
                    {isMultiPart
                      ? `Auto-split into ${bookParts.length} parts · Part 1 generated now, Parts 2–${bookParts.length} on demand`
                      : "Single part"}
                  </span>
                  <span>
                    {text.length.toLocaleString()} / {MAX_BOOK_CHARS.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : null}

            {showExtractedEditor ? (
              <div>
                <label htmlFor={extractedId} className="mb-1.5 block text-sm font-medium text-ink">
                  Extracted text <span className="font-normal text-muted">(review and edit if needed)</span>
                </label>
                <textarea
                  id={extractedId}
                  rows={7}
                  maxLength={MAX_BOOK_CHARS}
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
                  disabled={busy}
                  className="w-full resize-y rounded-lg border border-border-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink focus:border-ink focus:outline-none disabled:opacity-60"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted tabular-nums">
                  <span>
                    {isMultiPart
                      ? `Split into ${bookParts.length} parts · Same cast carried across parts`
                      : "Fits in 1 part"}
                  </span>
                  <span>
                    {text.length.toLocaleString()} / {MAX_BOOK_CHARS.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : null}

            {isMultiPart ? (
              <div className="rounded-xl border border-teal/25 bg-teal/5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-teal">
                    Multi-part book plan · {bookParts.length} parts
                  </p>
                  <span className="font-mono text-[10px] text-muted">
                    Lazy generation · Shared cast
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {bookParts.map((part, idx) => (
                    <span
                      key={part.index}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px]",
                        idx === 0
                          ? "border-accent/50 bg-accent-soft text-accent"
                          : "border-border bg-paper/70 text-muted",
                      ].join(" ")}
                    >
                      <span>{part.label}</span>
                      <span className="opacity-70">
                        · {idx === 0 ? "Now" : "On reach"}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor={titleId} className="mb-1.5 block text-sm font-medium text-ink">
                Book or chapter title <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id={titleId}
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Leave blank to auto-title"
                disabled={busy}
                className="h-11 w-full rounded-lg border border-border-strong bg-paper px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>
        </section>

        {notice ? (
          <div role="status" aria-live="polite" className="rounded-lg border border-teal/25 bg-teal/5 px-4 py-3 text-sm text-teal">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div role="alert" aria-live="polite" className="rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        ) : null}

        <section aria-labelledby="step-language" className="border-t border-border pt-8">
          <StepHeading
            id="step-language"
            number="02"
            title="Output language"
            hint="Pick the language your full cast will perform in."
          />
          <LanguageCardGrid value={language} onChange={setLanguage} disabled={busy} />
        </section>

        <section aria-labelledby="step-generate" className="border-t border-border pt-8">
          <StepHeading
            id="step-generate"
            number="03"
            title="Generate & cast"
            hint={
              isMultiPart
                ? `Generates Part 1 of ${bookParts.length} now and locks the cast. Parts 2–${bookParts.length} generate lazily when you reach them.`
                : "Kissa splits the script, finds every speaker, and assigns a distinct Sarvam voice."
            }
          />

          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-paper px-4 py-3 text-sm text-muted">
            <span className="font-medium text-ink">{languageLabel(language)}</span>
            <span aria-hidden="true">·</span>
            <span>{text.trim().length.toLocaleString()} characters</span>
            <span aria-hidden="true">·</span>
            <span>
              {isMultiPart
                ? `${bookParts.length} parts (Part 1 first)`
                : "1 part · Up to 4 voices"}
            </span>
          </div>

          {progress >= 0 ? (
            <div className="mb-4">
              <GenerationStepper active={progress} />
            </div>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md bg-accent px-6 text-[15px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto cursor-pointer"
          >
            {busy ? (
              <>
                <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {scanning ? "Reading your file..." : isMultiPart ? "Generating Part 1..." : "Generating audiobook..."}
              </>
            ) : isMultiPart ? (
              `Start Book (Generate Part 1 of ${bookParts.length})`
            ) : (
              "Generate Multi-Voice Audiobook"
            )}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Live generation uses Sarvam 105B and Bulbul v4 Flash. Your book stays private to this browser.
          </p>
        </section>
      </form>

      <aside className="space-y-6 lg:col-span-4">
        <section className="rounded-lg border border-border-strong bg-surface p-5">
          <h2 className="font-story text-[26px] leading-none text-ink">How long books work</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">Split into bite-sized parts.</span> Upload up to 48,000 characters; Kissa splits along chapter and paragraph breaks.
            </li>
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">Same cast across every part.</span> Voices cast in Part 1 stay locked as you move into Part 2, 3, and beyond.
            </li>
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">Spoken recall between parts.</span> Lock in what you heard and keep your 2027 reading streak alive.
            </li>
          </ul>
        </section>

        <section className="rounded-lg border border-border-strong bg-surface p-5">
          <h2 className="font-story text-[26px] leading-none text-ink">Your books &amp; chapters</h2>
          {chapters.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Books you create stay private to this browser and show up here.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {chapters.map((ch) => (
                <li key={ch.storyId} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <Link href={`/story/${ch.storyId}`} className="group min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-ink transition-colors group-hover:text-accent">
                      {ch.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                      {languageLabel(ch.language)}
                      {ch.partCount && ch.partCount > 1
                        ? ` · ${ch.partCount} parts`
                        : ` · ${ch.segmentCount} ${ch.segmentCount === 1 ? "line" : "lines"}`}
                    </p>
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove from list"
                    onClick={() => handleRemoveChapter(ch)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper-elevated hover:text-danger cursor-pointer"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <ProWaitlistCard source="create" />
      </aside>
    </div>
  );
}
