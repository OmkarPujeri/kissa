import Link from "next/link";
import { BookCover } from "@/components/BookCover";
import type { BookCategory, CoverKey } from "@/lib/catalog";
import { languageTag } from "@/lib/languages";
import type { LanguageCode } from "@/lib/schema";

export interface LibraryBook {
  id: string;
  slug: string;
  title: string;
  author: string;
  category: BookCategory;
  edition?: "excerpt" | "adaptation" | "original";
  editionLabel?: string;
  cover: CoverKey;
  coverImage: string;
  blurb: string;
  language: LanguageCode;
  voiceCount: number;
  durationMin: number;
  segmentCount: number;
  featuredLine: string;
  featuredSpeaker: string;
}

export function BookCard({ book }: { book: LibraryBook }) {
  return (
    <Link
      prefetch={false}
      href={`/story/${book.id}`}
      className="group flex min-w-0 w-[164px] shrink-0 snap-start flex-col md:w-full"
    >
      {/* Inner child carries the physical book lift so the hitbox stays rock-steady */}
      <div
        aria-hidden="true"
        className="relative will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:-translate-y-1.5"
      >
        <BookCover src={book.coverImage} title={book.title} author={book.author} />

        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 translate-y-1 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[12px] font-medium text-accent-ink shadow-md">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
            Open chapter
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-0.5">
        <h3 className="font-story text-[17.5px] leading-[1.22] tracking-[-0.01em] text-ink transition-colors group-hover:text-brand line-clamp-2">
          {book.title}
        </h3>
        <p className="truncate text-[13px] text-muted">
          {book.author.replace(/ \(Adapted Excerpt\)$/, "")}
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 pt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
          <span className="font-medium text-muted">{languageTag(book.language)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {book.voiceCount} {book.voiceCount === 1 ? "voice" : "voices"}
          </span>
          <span aria-hidden="true">·</span>
          <span>~{book.durationMin}m</span>
        </p>
      </div>
    </Link>
  );
}
