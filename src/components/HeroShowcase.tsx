"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { LibraryBook } from "@/components/BookCard";
import { languageLabel, languageTag } from "@/lib/languages";

interface HeroShowcaseProps {
  books: LibraryBook[];
}

export function HeroShowcase({ books }: HeroShowcaseProps) {
  const featuredBooks = books.slice(0, 7);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const active = featuredBooks[selectedIdx] ?? books[0];

  if (!active) return null;

  return (
    <div className="space-y-8">
      {/* Horizontal book cover selector strip */}
      <div
        role="tablist"
        aria-label="Featured audiobooks"
        className="no-scrollbar -mx-4 flex items-end justify-start gap-3 overflow-x-auto px-4 pb-2 pt-2 sm:mx-0 sm:justify-center sm:gap-4 sm:px-0"
      >
        {featuredBooks.map((book, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={book.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedIdx(idx)}
              className={[
                "group relative shrink-0 cursor-pointer rounded-[10px] transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "w-[116px] -translate-y-2 ring-2 ring-accent sm:w-[132px]"
                  : "w-[96px] opacity-65 hover:-translate-y-1 hover:opacity-95 sm:w-[110px]",
              ].join(" ")}
            >
              <div
                className="relative aspect-[2/3] w-full overflow-hidden rounded-[9px] bg-surface"
                style={{ boxShadow: "var(--shadow-book)" }}
              >
                <Image
                  src={book.coverImage}
                  alt={book.title}
                  fill
                  priority={idx < 4}
                  sizes="140px"
                  className="object-cover"
                />
                <span className="absolute right-1.5 top-1.5 rounded bg-paper/85 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.06em] text-ink backdrop-blur-sm">
                  {languageTag(book.language)}
                </span>
              </div>
              <span className="sr-only">{book.title}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Stage Card */}
      <div
        className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-border-strong bg-surface/90 p-5 backdrop-blur-md sm:p-7"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="grid items-center gap-6 sm:grid-cols-[176px_minmax(0,1fr)] sm:gap-8">
          <Link
            href={`/story/${active.id}`}
            className="group relative mx-auto aspect-[2/3] w-[156px] overflow-hidden rounded-[10px] bg-paper-elevated sm:mx-0 sm:w-[176px]"
            style={{ boxShadow: "var(--shadow-book)" }}
          >
            <Image
              src={active.coverImage}
              alt={`${active.title} by ${active.author}`}
              fill
              priority
              sizes="180px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/15"
            />
          </Link>

          <div className="min-w-0 space-y-4 text-left">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                  {languageLabel(active.language)}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  {active.category} · Full cast ({active.voiceCount} voices)
                </span>
              </div>
              <h2 className="font-story text-[28px] leading-[1.1] tracking-[-0.015em] text-ink sm:text-[34px]">
                {active.title}
              </h2>
              <p className="text-sm text-muted">{active.author}</p>
            </div>

            <p className="text-[15px] leading-[1.6] text-ink/85">
              {active.blurb}
            </p>

            {/* Sample spoken line from the cast */}
            <div className="rounded-xl border border-border bg-paper/75 px-4 py-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                <span>{active.featuredSpeaker}</span>
              </div>
              <p className="mt-1 font-story text-[17px] italic leading-[1.5] text-ink">
                “{active.featuredLine}”
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/story/${active.id}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                Listen & Talk to Cast
              </Link>
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border-strong px-5 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-white/5"
              >
                Create your own audiobook
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
