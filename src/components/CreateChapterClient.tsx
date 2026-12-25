"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  GenerationStepper,
  LanguageCardGrid,
  SourceModeTabs,
  StepHeading,
  type SourceMode,
} from "@/components/CreateWizardParts";
import { ProWaitlistCard } from "@/components/ProWaitlistCard";
import { languageLabel } from "@/lib/languages";
import {
  loadMyChapters,
  removeMyChapter,
  saveMyChapter,
  type MyChapterEntry,
} from "@/lib/memory";
import type { LanguageCode } from "@/lib/schema";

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
            : "Could not read that page right now. Try again or paste the text instead.",
        );
        return;
      }

      const extracted = typeof data?.text === "string" ? data.text.trim() : "";
      if (!extracted) {
        setError("Could not read any text from that page. Try a sharper photo or paste the text instead.");
        return;
      }

      setText(extracted);
      setNotice(
        data?.truncated
          ? "We read your page and trimmed it to the first 4,000 characters so it fits. Review it before generating."
          : "We read your page. Review the extracted text before generating.",
      );
    } catch {
      setError("Network error while reading that page. Please try again.");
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

  const handleRemoveChapter = (storyId: string) => {
    removeMyChapter(storyId);
    setChapters(loadMyChapters());
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;

    const trimmed = text.trim();
    if (!trimmed) {
      setError(
        mode === "paste"
          ? "Paste a chapter or short story first."
          : "Extract the text from your source first, then generate the audiobook.",
      );
      return;
    }
    if (trimmed.length < 120) {
      setError("Add at least 120 characters so there is enough story to voice.");
      return;
    }

    setError(null);
    setNotice(null);
    setSubmitting(true);
    setProgress(1);
    progressTimerRef.current = window.setTimeout(() => setProgress(2), 1800);

    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, title: title.trim() || undefined, language }),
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
      saveMyChapter({
        storyId: data.storyId,
        title: data.title,
        language: data.language,
        segmentCount: data.segmentCount,
        characterNames: data.characterNames,
        createdAt: new Date().toISOString(),
      });
      setChapters(loadMyChapters());
      window.setTimeout(() => router.push(`/story/${data.storyId}`), 500);
    } catch {
      setError("Network error while creating your chapter. Please try again.");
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
            hint="Upload a PDF, paste a chapter, or try the ready sample."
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
                    {scanFile ? scanFile.name : "Drop a PDF or page photo here"}
                  </span>
                  <span className="text-sm text-muted">
                    {scanFile
                      ? `${Math.max(1, Math.round(scanFile.size / 1024)).toLocaleString()} KB · tap to choose another`
                      : "or tap to choose a file. PDF, JPEG, PNG, or WebP, up to 10 MB."}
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
                    {scanning ? "Reading your page..." : "Extract text"}
                  </button>
                  <span className="text-xs text-muted">Your upload is sent to Sarvam for reading and is not stored by Kissa.</span>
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
                  Story or chapter text
                </label>
                <textarea
                  id={textId}
                  rows={9}
                  maxLength={4000}
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
                  placeholder="Paste a book chapter or short story (120 to 4,000 characters)..."
                  disabled={busy}
                  className="w-full resize-y rounded-lg border border-border-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60"
                />
                <p className="mt-1.5 text-right font-mono text-[11px] text-muted tabular-nums">
                  {text.length.toLocaleString()} / 4,000
                </p>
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
                  maxLength={4000}
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
                  disabled={busy}
                  className="w-full resize-y rounded-lg border border-border-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink focus:border-ink focus:outline-none disabled:opacity-60"
                />
                <p className="mt-1.5 text-right font-mono text-[11px] text-muted tabular-nums">
                  {text.length.toLocaleString()} / 4,000
                </p>
              </div>
            ) : null}

            <div>
              <label htmlFor={titleId} className="mb-1.5 block text-sm font-medium text-ink">
                Chapter title <span className="font-normal text-muted">(optional)</span>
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
            hint="Kissa splits the script, finds every speaker, and assigns a distinct Sarvam voice."
          />

          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-paper px-4 py-3 text-sm text-muted">
            <span className="font-medium text-ink">{languageLabel(language)}</span>
            <span aria-hidden="true">·</span>
            <span>{text.trim().length.toLocaleString()} characters</span>
            <span aria-hidden="true">·</span>
            <span>Up to 4 voices</span>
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
                {scanning ? "Reading your page..." : "Generating audiobook..."}
              </>
            ) : (
              "Generate Multi-Voice Audiobook"
            )}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Live generation uses Sarvam 105B and Bulbul v4 Flash. Your chapter stays private to this browser.
          </p>
        </section>
      </form>

      <aside className="space-y-6 lg:col-span-4">
        <section className="rounded-lg border border-border-strong bg-surface p-5">
          <h2 className="font-story text-[26px] leading-none text-ink">What you get</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">A distinct voice for every character.</span> No two speakers sound the same.
            </li>
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">Spoiler-free questions.</span> Pause anywhere and ask a character what they know so far.
            </li>
            <li className="border-t border-border pt-3">
              <span className="font-semibold text-ink">Recall cards.</span> Two quick questions turn listening into remembering.
            </li>
          </ul>
        </section>

        <section className="rounded-lg border border-border-strong bg-surface p-5">
          <h2 className="font-story text-[26px] leading-none text-ink">Your chapters</h2>
          {chapters.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Chapters you create stay private to this browser and show up here.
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
                      {languageLabel(ch.language)} · {ch.segmentCount} {ch.segmentCount === 1 ? "line" : "lines"}
                    </p>
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove from list"
                    onClick={() => handleRemoveChapter(ch.storyId)}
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
