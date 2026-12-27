"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { LibraryBook } from "@/components/BookCard";
import { BookCover } from "@/components/BookCover";

export function BookMarquee({ books }: { books: LibraryBook[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || books.length === 0) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      tweenRef.current = gsap.to(track, {
        xPercent: -50,
        duration: Math.max(36, books.length * 3.4),
        ease: "none",
        repeat: -1,
      });
    }, track);

    return () => {
      tweenRef.current = null;
      ctx.revert();
    };
  }, [books.length]);

  const slowDown = () => {
    if (!tweenRef.current) return;
    gsap.to(tweenRef.current, { timeScale: 0.2, duration: 0.55, ease: "power2.out" });
  };

  const resumeSpeed = () => {
    if (!tweenRef.current) return;
    gsap.to(tweenRef.current, { timeScale: 1, duration: 0.65, ease: "power2.out" });
  };

  if (books.length === 0) return null;

  const doubled = [...books, ...books];

  return (
    <div
      className="relative overflow-hidden py-4"
      onMouseEnter={slowDown}
      onMouseLeave={resumeSpeed}
      onFocus={slowDown}
      onBlur={resumeSpeed}
    >
      {/* Left & right warm paper edge masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 sm:w-24"
        style={{
          background: "linear-gradient(90deg, var(--paper) 0%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 sm:w-24"
        style={{
          background: "linear-gradient(270deg, var(--paper) 0%, transparent 100%)",
        }}
      />

      <div
        ref={trackRef}
        className="flex w-max items-end gap-5 will-change-transform motion-reduce:w-full motion-reduce:overflow-x-auto motion-reduce:px-4 sm:gap-7"
      >
        {doubled.map((book, idx) => {
          const isDuplicate = idx >= books.length;
          return (
            <Link
              key={`${book.id}-${idx}`}
              href={`/story/${book.id}`}
              tabIndex={isDuplicate ? -1 : 0}
              aria-hidden={isDuplicate || undefined}
              className="group block w-[132px] shrink-0 sm:w-[154px]"
            >
              <div className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2">
                <BookCover
                  src={book.coverImage}
                  title={book.title}
                  author={book.author}
                  priority={idx < 6}
                />
              </div>
              <p className="mt-2.5 truncate font-story text-[14.5px] leading-snug text-ink transition-colors group-hover:text-brand">
                {book.title}
              </p>
              <p className="truncate text-[12px] text-muted">{book.author}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
