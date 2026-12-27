"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookCard, type LibraryBook } from "@/components/BookCard";
import { LANGUAGES, languageTag } from "@/lib/languages";
import { loadMyChapters, type MyChapterEntry } from "@/lib/memory";

const SECTIONS = ["All", "Kids", "Stories", "Novels", "Essays"] as const;
type Section = (typeof SECTIONS)[number] | "Yours";

// Older catalog categories combine a story's language and its genre.
function bookSection({ category }: LibraryBook) {
  return category === "Hindi Stories" || category === "Marathi" || category === "Hinglish"
    ? "Stories"
    : category;
}

export function LibraryShelf({ books }: { books: LibraryBook[] }) {
  const [filter, setFilter] = useState<Section>("All");
  const [language, setLanguage] = useState("");
  const [query, setQuery] = useState("");
  const [myChapters, setMyChapters] = useState<MyChapterEntry[]>([]);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setMyChapters(loadMyChapters());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.trim().toLowerCase();
  const matches = (book: MyChapterEntry | LibraryBook) => {
    if (language && book.language !== language) return false;
    if (!q) return true;
    const option = LANGUAGES.find((lang) => lang.code === book.language);
    const fields = [book.title, option?.label, option?.nativeLabel];
    if ("author" in book) fields.push(book.author, bookSection(book));
    return fields.some((value) => value?.toLowerCase().includes(q));
  };
  const filteredBooks = books.filter(
    (book) => (filter === "All" || filter === bookSection(book)) && matches(book),
  );
  const filteredChapters = filter === "All" || filter === "Yours" ? myChapters.filter(matches) : [];
  const resultCount = filteredBooks.length + filteredChapters.length;
  const sections: readonly Section[] = myChapters.length ? [...SECTIONS, "Yours"] : SECTIONS;

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        grid.children,
        { y: 10 },
        {
          y: 0,
          duration: 0.42,
          stagger: { amount: 0.18 },
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, grid);

    return () => ctx.revert();
  }, [filter, language]);

  return (
    <div className="space-y-10">
      {/* Search & Category Filter Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Book categories">
          {sections.map((item) => {
            const selected = filter === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(item)}
                className={[
                  "h-10 shrink-0 rounded-full px-2.5 text-[13px] sm:px-4 sm:text-sm font-medium transition-colors cursor-pointer",
                  selected ? "bg-accent text-accent-ink" : "bg-paper-elevated text-muted hover:text-ink",
                ].join(" ")}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 lg:flex-nowrap">
          <select
            aria-label="Original language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="h-10 cursor-pointer rounded-full border border-border-strong bg-surface px-3 text-sm text-ink"
          >
            <option value="">All languages</option>
            {LANGUAGES.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
          <div className="relative min-w-40 flex-1 lg:min-w-56">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title or author"
              aria-label="Search books by title or author"
              className="h-10 w-full rounded-full border border-border-strong bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand"
            />
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        {resultCount} {resultCount === 1 ? "result" : "results"}
      </p>
      {resultCount === 0 && (
        <div className="rounded-[20px] border border-border bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <p className="font-story text-2xl text-ink">No matching books on this shelf</p>
          <p className="mt-1.5 text-sm text-muted">
            <button
              type="button"
              className="text-link underline underline-offset-4"
              onClick={() => {
                setQuery("");
                setFilter("All");
                setLanguage("");
              }}
            >
              Clear search and filters
            </button>
          </p>
        </div>
      )}
      {filteredBooks.length > 0 && (
        <div
          ref={gridRef}
          className="library-grid grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        >
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}

      {/* User's own created chapters stored locally */}
      {filteredChapters.length > 0 ? (
        <section aria-labelledby="my-chapters-heading" className="border-t border-border pt-10">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 id="my-chapters-heading" className="font-story text-[26px] text-ink">
              Your chapters
            </h2>
            <Link href="/create" className="text-sm font-medium text-brand hover:opacity-75">
              + Create another
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredChapters.map((entry) => (
              <Link
                key={entry.storyId}
                href={`/story/${entry.storyId}`}
                className="group flex flex-col justify-between gap-3 rounded-[18px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong"
              >
                <div>
                  <h3 className="font-story text-[20px] leading-snug text-ink group-hover:text-brand">
                    {entry.title}
                  </h3>
                  <p className="mt-1 font-mono text-[11.5px] text-ink-muted tabular-nums">
                    {languageTag(entry.language)} · {entry.characterNames.length} voices ·{" "}
                    {entry.segmentCount} lines
                  </p>
                </div>
                <span className="text-[13px] font-medium text-ink">Open chapter →</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
