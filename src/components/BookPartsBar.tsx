"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  updateMultiPartBookPart,
  type MultiPartBook,
} from "@/lib/memory";
import type { Character } from "@/lib/schema";

interface BookPartsBarProps {
  book: MultiPartBook;
  currentPartIndex: number;
  currentStoryEnded: boolean;
  onBookUpdated: (book: MultiPartBook) => void;
  onOpenRecall: () => void;
}

interface IngestPartResponse {
  storyId: string;
  segmentCount: number;
  characters?: Character[];
  error?: string;
}

export function BookPartsBar({
  book,
  currentPartIndex,
  currentStoryEnded,
  onBookUpdated,
  onOpenRecall,
}: BookPartsBarProps) {
  const router = useRouter();
  const [generatingIndex, setGeneratingIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nextPart = book.parts[currentPartIndex + 1] ?? null;

  const openOrGeneratePart = async (partIndex: number) => {
    const part = book.parts[partIndex];
    if (!part || generatingIndex !== null) return;

    if (part.storyId) {
      router.push(`/story/${part.storyId}`);
      return;
    }

    if (!part.text.trim()) {
      setError("Source text for this part is no longer available in this browser.");
      return;
    }

    setError(null);
    setGeneratingIndex(partIndex);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: part.text,
          title: `${book.title} (${part.label})`,
          language: book.language,
          knownCharacters: book.characters,
        }),
      });
      const data = (await res.json().catch(() => null)) as IngestPartResponse | null;
      if (!res.ok || !data?.storyId) {
        setError(data?.error ?? "Could not generate the next part right now. Try again.");
        setGeneratingIndex(null);
        return;
      }

      const updated = updateMultiPartBookPart({
        bookId: book.bookId,
        partIndex,
        storyId: data.storyId,
        segmentCount: data.segmentCount,
        characters: Array.isArray(data.characters) ? data.characters : book.characters,
      });
      if (updated) onBookUpdated(updated);
      router.push(`/story/${data.storyId}`);
    } catch {
      setError("Network error while generating that part. Please try again.");
      setGeneratingIndex(null);
    }
  };

  return (
    <div className="mb-5 rounded-xl border border-border-strong bg-surface/85 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
            Multi-part book · Part {currentPartIndex + 1} of {book.parts.length}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Same cast locked across all parts ({book.characters.map((c) => c.name).join(", ")}).
          </p>
        </div>
        {nextPart ? (
          <button
            type="button"
            disabled={generatingIndex !== null}
            onClick={() => void openOrGeneratePart(nextPart.index)}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-55 cursor-pointer"
          >
            {generatingIndex === nextPart.index ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-accent-ink border-t-transparent" />
                Generating {nextPart.label}...
              </>
            ) : nextPart.storyId ? (
              `Go to ${nextPart.label} →`
            ) : (
              `Generate ${nextPart.label} →`
            )}
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" role="navigation" aria-label="Book parts">
        {book.parts.map((part) => {
          const isCurrent = part.index === currentPartIndex;
          const isLoading = generatingIndex === part.index;
          return (
            <button
              key={part.index}
              type="button"
              disabled={isCurrent || generatingIndex !== null}
              onClick={() => void openOrGeneratePart(part.index)}
              aria-current={isCurrent ? "page" : undefined}
              className={[
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-[10.5px] transition-colors",
                isCurrent
                  ? "border-accent bg-accent text-accent-ink font-semibold cursor-default"
                  : part.storyId
                    ? "border-teal/35 bg-teal/10 text-teal hover:border-teal cursor-pointer"
                    : "border-border-strong bg-paper/70 text-muted hover:border-ink/40 hover:text-ink cursor-pointer",
              ].join(" ")}
            >
              <span>{isLoading ? "Generating..." : part.label}</span>
              {!isCurrent && part.storyId ? <span aria-hidden="true">✓</span> : null}
            </button>
          );
        })}
      </div>

      {currentStoryEnded ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/35 bg-accent-soft px-3.5 py-2.5 text-xs">
          <span className="text-ink">
            Finished {book.parts[currentPartIndex]?.label}. Lock it in with a 30-second spoken recall before moving on.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenRecall}
              className="inline-flex h-8 items-center rounded-full bg-accent px-3.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover cursor-pointer"
            >
              Do Spoken Recall
            </button>
            {nextPart ? (
              <button
                type="button"
                disabled={generatingIndex !== null}
                onClick={() => void openOrGeneratePart(nextPart.index)}
                className="inline-flex h-8 items-center rounded-full border border-border-strong bg-paper px-3.5 text-xs font-medium text-ink hover:border-ink/40 cursor-pointer"
              >
                {nextPart.storyId ? `Next: ${nextPart.label}` : `Start ${nextPart.label}`}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
