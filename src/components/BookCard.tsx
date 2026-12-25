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
      href={`/story/${book.id}`}
      className="group flex w-[168px] shrink-0 snap-start flex-col sm:w-full"
    >
      {/* Inner child carries the lift so the outer link hitbox never shifts under pointer */}
      <div className="relative will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5">
        <BookCover
          src={book.coverImage}
          title={book.title}
          author={book.author}
          tag={languageTag(book.language)}
          editionBadge={book.edition === "adaptation" ? "Adapted" : book.edition === "original" ? "Original" : undefined}
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[10px] bg-paper/65 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-ink shadow-lg">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
            Listen
          </span>
        </div>
      </div>

      <div className="mt-2.5 space-y-0.5">
        <h3 className="font-story text-[17px] leading-[1.22] text-ink transition-colors group-hover:text-accent line-clamp-2">
          {book.title}
        </h3>
        <p className="truncate text-[13px] text-muted">{book.author}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 pt-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted/85">
          <span>{book.voiceCount} voices</span>
          <span aria-hidden="true">·</span>
          <span>~{book.durationMin} min</span>
          {book.editionLabel ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-accent/90">{book.edition === "excerpt" ? "Excerpt" : book.edition === "original" ? "Original" : "Adapted"}</span>
            </>
          ) : null}
        </p>
      </div>
    </Link>
  );
}
