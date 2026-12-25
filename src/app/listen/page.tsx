import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { LibraryBook } from "@/components/BookCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { KissaMark } from "@/components/KissaMark";
import { LibraryShelf } from "@/components/LibraryShelf";
import { SiteHeader } from "@/components/SiteHeader";
import { CATALOG } from "@/lib/catalog";
import { listDemoStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Listen: Full-Cast Audiobook Library | Kissa",
  description:
    "Browse and listen to full-cast audiobooks in English, Hindi, Marathi, and Hinglish. Pause any story to talk to the characters without spoilers.",
};

async function ListenLibraryContent() {
  const summaries = await listDemoStories();
  const byId = new Map(summaries.map((story) => [story.id, story]));
  const books: LibraryBook[] = CATALOG.flatMap((entry) => {
    const story = byId.get(entry.id);
    if (!story) return [];
    return [
      {
        id: entry.id,
        slug: entry.slug,
        title: entry.title,
        author: entry.author,
        category: entry.category,
        edition: entry.edition,
        editionLabel: entry.editionLabel,
        cover: entry.cover,
        coverImage: entry.coverImage,
        blurb: entry.blurb,
        language: story.language,
        voiceCount: story.characters.length,
        durationMin: Math.max(2, Math.round(story.segmentCount / 7)),
        segmentCount: story.segmentCount,
        featuredLine: entry.featuredLine,
        featuredSpeaker: entry.featuredSpeaker,
      },
    ];
  });

  return <LibraryShelf books={books} />;
}

function LibrarySkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="h-10 w-96 max-w-full rounded-full bg-surface" />
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="aspect-[2/3] rounded-[10px] bg-surface" />
        ))}
      </div>
    </div>
  );
}

export default function ListenPage() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <SiteHeader active="listen" />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8 sm:py-10"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <h1 className="hero-enter font-story text-[38px] leading-[1.03] tracking-[-0.02em] text-ink sm:text-[48px]">
              Find a book and listen.
            </h1>
            <p className="hero-enter-delay-1 max-w-[54ch] text-[15.5px] leading-[1.6] text-muted">
              Classics, Indian literature, and essays performed by full casts in English, Hindi,
              Marathi, and Hinglish. Select any cover to open the interactive reader.
            </p>
          </div>
          <Link
            href="/create"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-border-strong px-5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            + Convert your own book
          </Link>
        </div>

        <ContinueListeningBar />

        <Suspense fallback={<LibrarySkeleton />}>
          <ListenLibraryContent />
        </Suspense>
      </main>

      <footer className="border-t border-border bg-paper/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3">
            <KissaMark size={24} />
            <span className="font-story text-[22px] leading-none text-ink">kissa</span>
          </div>
          <p className="text-xs leading-relaxed sm:text-right">
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, Saaras v4, and Document AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
