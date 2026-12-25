"use client";

import Link from "next/link";
import { useState } from "react";
import { downloadMemoryCardPng, formatMemoryCardText } from "@/lib/memoryCardExport";

export interface MemoryCardData {
  storyId: string;
  storyTitle: string;
  savedAt: string;
  remembered: string[];
  missed: string[];
}

export interface MemoryCardProps {
  card: MemoryCardData;
  author?: string;
  isSample?: boolean;
  compact?: boolean;
  quizMode?: boolean;
  onClose?: () => void;
}

function formatCardDate(savedAt: string): string {
  if (!savedAt) return "";
  const parsed = new Date(savedAt);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function MemoryCard({
  card,
  author,
  isSample = false,
  compact = false,
  quizMode = false,
  onClose,
}: MemoryCardProps) {
  const dateLabel = formatCardDate(card.savedAt);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const totalPoints = card.remembered.length + card.missed.length;
  const hideTakeaways = quizMode && !revealed;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatMemoryCardText(card));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownload = () => {
    if (downloadMemoryCardPng(card)) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 1800);
    }
  };

  return (
    <article
      className={[
        "relative overflow-hidden rounded-xl bg-[#F6F1E7] text-[#181512] transition-shadow",
        compact ? "p-5 sm:p-6" : "p-6 sm:p-7",
      ].join(" ")}
      style={{
        boxShadow:
          "0 18px 40px -18px rgba(2, 6, 14, 0.72), 0 2px 6px rgba(2, 6, 14, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.75)",
      }}
    >
      {/* Subtle archival top rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#181512]/85"
      />

      {/* Header colophon */}
      <header className="flex items-baseline justify-between gap-4 border-b border-[#DCD3C2] pb-3.5">
        <div className="min-w-0">
          <h3 className="font-story text-[24px] leading-[1.14] tracking-[-0.02em] text-[#181512] text-balance sm:text-[26px]">
            {card.storyTitle}
          </h3>
          {author || isSample ? (
            <p className="mt-1 text-[13px] text-[#5E554B]">
              {author ? author : null}
              {author && isSample ? " · " : null}
              {isSample ? "Sample card" : null}
            </p>
          ) : null}
        </div>

        <div className="shrink-0 text-right">
          {totalPoints > 0 ? (
            <p className="font-mono text-[12px] font-medium text-[#1F5E43] tabular-nums">
              {card.remembered.length}/{totalPoints} recalled
            </p>
          ) : null}
          {dateLabel ? (
            <time
              dateTime={card.savedAt}
              className="mt-0.5 block text-[12px] text-[#6E6458] tabular-nums"
            >
              {dateLabel}
            </time>
          ) : null}
        </div>
      </header>

      {/* Body: Flashback veiled state OR crisp editorial takeaway ledger */}
      {hideTakeaways ? (
        <div className="py-8 text-center">
          <p className="mx-auto max-w-[34ch] font-story text-[19px] leading-[1.45] text-[#181512]">
            Pause for a moment. What were the {totalPoints || "key"} moments you remember from{" "}
            <span className="italic">{card.storyTitle}</span>?
          </p>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-5 inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#181512] px-5 text-[13px] font-medium text-[#F6F1E7] transition-colors hover:bg-[#2F2923]"
          >
            Reveal notes
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E5DDD0]">
          {/* Remembered */}
          <section aria-label="What you remembered" className="py-4">
            <h4 className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold tracking-[0.02em] text-[#1F5E43]">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Remembered</span>
            </h4>

            {card.remembered.length > 0 ? (
              <ul className="space-y-2 text-[14.5px] leading-[1.58] text-[#221E1A]">
                {card.remembered.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#1F5E43]"
                    />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] leading-relaxed text-[#6E6458]">
                No points matched yet. Revisit the chapter to lock them in.
              </p>
            )}
          </section>

          {/* Worth revisiting */}
          {card.missed.length > 0 ? (
            <section aria-label="Worth revisiting" className="py-4">
              <h4 className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold tracking-[0.02em] text-[#9A4D17]">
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
                  className="shrink-0"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>To revisit next time</span>
              </h4>

              <ul className="space-y-2 text-[14.5px] leading-[1.58] text-[#3B332B]">
                {card.missed.map((item, idx) => (
                  <li key={`${idx}-${item}`} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A4D17]"
                    />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="py-3.5 text-[13.5px] font-medium text-[#1F5E43]">
              Every key point recalled cleanly.
            </p>
          )}
        </div>
      )}

      {/* Quiet editorial footer controls */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCD3C2] pt-3.5 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 font-medium text-[#181512] transition-opacity hover:opacity-65"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>{downloaded ? "Saved PNG" : "Save PNG"}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[32px] cursor-pointer items-center font-medium text-[#5E554B] transition-colors hover:text-[#181512]"
          >
            <span>{copied ? "Copied" : "Copy text"}</span>
          </button>

          {quizMode && revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(false)}
              className="inline-flex min-h-[32px] cursor-pointer items-center font-medium text-[#5E554B] transition-colors hover:text-[#181512]"
            >
              Hide again
            </button>
          ) : null}
        </div>

        {onClose ? (
          <div className="flex items-center gap-3">
            <Link
              href="/cards"
              className="font-medium text-[#5E554B] underline underline-offset-4 transition-colors hover:text-[#181512]"
            >
              All cards
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#181512] px-4 text-[12px] font-medium text-[#F6F1E7] transition-colors hover:bg-[#2F2923]"
            >
              Done
            </button>
          </div>
        ) : (
          <span className="font-story text-[13px] italic text-[#7B7063]">kissa</span>
        )}
      </footer>
    </article>
  );
}
