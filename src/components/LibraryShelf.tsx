"use client";

import { useMemo, useState } from "react";
import { BookCard, type LibraryBook } from "@/components/BookCard";
import { CATEGORY_ORDER, LIBRARY_FILTERS, type LibraryFilter } from "@/lib/catalog";

export function LibraryShelf({ books }: { books: LibraryBook[] }) {
  const [filter, setFilter] = useState<LibraryFilter>("All");
  const [query, setQuery] = useState("");

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (filter !== "All" && b.category !== filter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [books, filter, query]);

  const categories = filter === "All" ? CATEGORY_ORDER : [filter];

  return (
    <div className="space-y-8">
      {/* Search & Filter bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          role="tablist"
          aria-label="Book categories"
        >
          {LIBRARY_FILTERS.map((item) => {
            const selected = filter === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(item)}
                className={[
                  "h-9 shrink-0 rounded-full border px-4 text-[13px] font-medium transition-colors cursor-pointer",
                  selected
                    ? "border-accent bg-accent text-accent-ink font-semibold"
                    : "border-border-strong bg-surface/65 text-muted hover:border-ink/40 hover:text-ink",
                ].join(" ")}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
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
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or author..."
            aria-label="Search books by title or author"
            className="h-10 w-full rounded-full border border-border-strong bg-surface/75 pl-10 pr-4 text-sm text-ink placeholder:text-muted/75 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface/60 px-6 py-12 text-center">
          <p className="font-story text-2xl text-ink">No matching books found</p>
          <p className="mt-1.5 text-sm text-muted">
            Try clearing your search or upload your own chapter in Create Audiobook.
          </p>
        </div>
      ) : query.trim() ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <div className="space-y-9">
          {categories.map((category) => {
            const shelf = filteredBooks.filter((b) => b.category === category);
            if (shelf.length === 0) return null;
            return (
              <section key={category} aria-labelledby={`shelf-${category}`}>
                <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-border pb-2.5">
                  <h3
                    id={`shelf-${category}`}
                    className="font-story text-[24px] leading-none text-ink sm:text-[26px]"
                  >
                    {category}
                  </h3>
                  <span className="mono-label text-muted">
                    {String(shelf.length).padStart(2, "0")}{" "}
                    {shelf.length === 1 ? "title" : "titles"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
                  {shelf.map((book) => (
                    <BookCard key={book.id} book={book} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
