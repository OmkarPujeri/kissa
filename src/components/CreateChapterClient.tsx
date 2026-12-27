"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  LanguageCardGrid,
  SourceModeTabs,
  StepHeading,
  type SourceMode,
} from "@/components/CreateWizardParts";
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

interface Draft {
  text: string | null;
  title: string;
  truncated?: boolean;
}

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

  const [mode, setMode] = useState<SourceMode>("pdf");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [drafts, setDrafts] = useState<Record<SourceMode, Draft>>({
    pdf: { text: null, title: "" },
    paste: { text: "", title: "" },
    sample: { text: null, title: "" },
  });
  const draft = drafts[mode];
  const { title } = draft;
  const text = draft.text ?? "";
  const updateDraft = (changes: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [mode]: { ...prev[mode], ...changes } }));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [chapters, setChapters] = useState<MyChapterEntry[]>([]);
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const busy = submitting || scanning;

  const bookParts = useMemo(() => splitBookIntoParts(text), [text]);
  const isMultiPart = bookParts.length > 1;

  useEffect(() => {
    queueMicrotask(() => setChapters(loadMyChapters()));
  }, []);

  const handleScanFile = (file: File | null) => {
    if (!file || busy) return;
    setError(null);
    if (!isAllowedScanFile(file)) {
      setError("Unsupported file type. Use a PDF, JPEG, PNG, or WebP page.");
      return;
    }
    if (file.size > MAX_SCAN_BYTES) {
      setError("That file is too large. Keep pages and PDFs under 10 MB.");
      return;
    }
    setScanFile(file);
    updateDraft({ text: null, title: "", truncated: false });
  };

  const runScan = async (fileToScan: File) => {
    setError(null);
    setScanning(true);
    try {
      const form = new FormData();
      form.append("file", fileToScan);
      // Let OCR detect the source script independently of the listening language.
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

      updateDraft({ text: extracted, truncated: data?.truncated });
    } catch {
      setError("Network error while reading that file. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const handleTrySamplePdf = async () => {
    if (busy) return;
    setError(null);
    setScanning(true);
    try {
      const res = await fetch("/samples/alice-chapter-1.pdf");
      if (!res.ok) {
        setError("Could not load the sample PDF right now. Try again or paste the text instead.");
        return;
      }
      const blob = await res.blob();
      const file = new File([blob], "alice-chapter-1.pdf", { type: "application/pdf" });
      await runScan(file);
    } catch {
      setError("Network error while loading the sample PDF. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const handleRemoveChapter = (chapter: MyChapterEntry) => {
    if (
      !window.confirm(
        chapter.bookId
          ? "Remove this book and its remaining part texts from this browser?"
          : "Remove this chapter link from this browser?",
      )
    )
      return;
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
    setSubmitting(true);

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
          title: part1Title?.slice(0, 120),
          language,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        IngestSuccessResponse | { error?: string } | null;

      if (!res.ok || !data || !("storyId" in data)) {
        setError(
          data && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not turn that chapter into audio right now. Please try again.",
        );
        setSubmitting(false);
        return;
      }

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
      router.push(`/story/${data.storyId}`);
    } catch {
      setError("Network error while creating your audiobook. Please try again.");
      setSubmitting(false);
    }
  };

  const canEdit = draft.text !== null;
  const editorId = mode === "paste" ? textId : extractedId;

  return (
    <div className="space-y-9">
      <form onSubmit={handleSubmit} noValidate className="space-y-6 border-y border-border py-7">
        <section aria-labelledby="step-source">
          <StepHeading id="step-source" number="01" title="Add your chapter" />
          <SourceModeTabs
            mode={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            disabled={busy}
          />

          <div className="mt-4 space-y-3">
            {mode === "pdf" ? (
              <>
                <label
                  htmlFor={fileInputId}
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
                    "flex cursor-pointer focus-within:outline-2 focus-within:outline-brand flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed px-5 py-9 text-center transition-colors",
                    dragActive
                      ? "border-ink bg-paper-elevated"
                      : "border-border-strong bg-book-page hover:border-ink",
                    busy ? "pointer-events-none opacity-60" : "",
                  ].join(" ")}
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-ink">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                      <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
                    </svg>
                  </span>
                  <span className="text-[15px] font-semibold text-ink break-all">
                    {scanFile ? scanFile.name : "Choose a file or drop it here"}
                  </span>
                  <span className="text-sm text-muted">
                    {scanFile
                      ? `${Math.max(1, Math.round(scanFile.size / 1024)).toLocaleString()} KB · tap to choose another`
                      : "PDF, JPG, PNG or WebP up to 10 MB"}
                  </span>
                  <input
                    id={fileInputId}
                    type="file"
                    accept={SCAN_ACCEPT}
                    disabled={busy}
                    onChange={(e) => {
                      handleScanFile(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
                {scanFile && !canEdit && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (scanFile) void runScan(scanFile);
                      }}
                      disabled={!scanFile || busy}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      {scanning ? "Reading your file..." : "Extract text"}
                    </button>
                    <span className="text-xs text-muted">
                      You can edit the text before creating your audiobook.
                    </span>
                  </div>
                )}
              </>
            ) : null}

            {mode === "sample" ? (
              <div className="flex flex-col gap-4 rounded-[18px] border border-border bg-book-page p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-story text-[22px] leading-tight text-ink">
                    Alice in Wonderland, Chapter I
                  </p>
                  <p className="text-sm text-muted">Lewis Carroll · PDF · 58 KB</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <a
                    href="/samples/alice-chapter-1.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-muted underline underline-offset-4 hover:text-ink"
                  >
                    Preview PDF
                  </a>
                  {!canEdit && (
                    <button
                      type="button"
                      onClick={() => void handleTrySamplePdf()}
                      disabled={busy}
                      className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                    >
                      {scanning ? "Reading sample…" : "Extract text"}
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {canEdit && (
              <div>
                <label htmlFor={editorId} className="mb-1.5 block text-sm font-medium text-ink">
                  {mode === "paste" ? (
                    "Book or chapter text"
                  ) : (
                    <>
                      Extracted text{" "}
                      <span className="font-normal text-muted">(review and edit if needed)</span>
                    </>
                  )}
                </label>
                {draft.truncated && (
                  <p role="status" className="mb-2 text-sm text-danger">
                    Only the first {MAX_BOOK_CHARS.toLocaleString()} characters fit. Check the ending before
                    you continue.
                  </p>
                )}
                <textarea
                  key={mode}
                  id={editorId}
                  rows={mode === "paste" ? 6 : 7}
                  maxLength={MAX_BOOK_CHARS}
                  value={text}
                  onChange={(e) => {
                    updateDraft({ text: e.target.value });
                    if (error) setError(null);
                  }}
                  placeholder="Enter at least 120 characters…"
                  disabled={busy}
                  className="w-full resize-y rounded-lg border border-border-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted tabular-nums">
                  <span>{text.trim().length < 120 ? "Minimum 120 characters" : ""}</span>
                  <span>
                    {text.length.toLocaleString()} / {MAX_BOOK_CHARS.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {isMultiPart && (
              <p className="text-sm text-muted">
                Your book has {bookParts.length} parts. Kissa creates the first now, then uses the same
                voices as you open each new part.
              </p>
            )}
            {canEdit && (
              <div>
                <label htmlFor={titleId} className="mb-1.5 block text-sm font-medium text-ink">
                  Book or chapter title <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id={titleId}
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => updateDraft({ title: e.target.value })}
                  placeholder="Leave blank for a suggested title"
                  disabled={busy}
                  className="h-11 w-full rounded-lg border border-border-strong bg-paper px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60"
                />
              </div>
            )}
          </div>
        </section>

        {error ? (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        ) : null}

        {canEdit && (
          <>
            <section aria-labelledby="step-language" className="border-t border-border pt-6">
              <StepHeading id="step-language" number="02" title="Choose a listening language" />
              <LanguageCardGrid value={language} onChange={setLanguage} disabled={busy} />
            </section>

            <div>
              <button
                type="submit"
                aria-live="polite"
                disabled={busy || text.trim().length < 120}
                className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-accent px-7 text-[15px] font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto cursor-pointer"
              >
                {busy ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-current border-t-transparent"
                    />
                    {isMultiPart ? "Creating part 1…" : "Creating audiobook…"}
                  </>
                ) : isMultiPart ? (
                  `Create part 1 of ${bookParts.length}`
                ) : (
                  "Create audiobook"
                )}
              </button>
            </div>
          </>
        )}
        <p className="text-sm leading-relaxed text-muted">
          Kissa sends files and text to Sarvam for processing. Anyone with the chapter link can open the
          generated story. Avoid sensitive material.
        </p>
      </form>

      {chapters.length > 0 && (
        <section>
          <h2 className="font-story text-[26px] leading-none text-ink">Your chapters</h2>
          <ul className="mt-3 divide-y divide-border">
            {chapters.map((ch) => (
              <li
                key={ch.storyId}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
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
                  aria-label={`Remove ${ch.title} from list`}
                  onClick={() => handleRemoveChapter(ch)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper-elevated hover:text-danger cursor-pointer"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
