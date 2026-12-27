import type { Metadata } from "next";
import { Suspense } from "react";
import { libraryBooks } from "@/lib/library";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { LibraryShelf } from "@/components/LibraryShelf";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Library",
  description:
    "Browse and listen to full-cast audiobooks in English, Hindi, Marathi, and Hinglish. Pause any story to talk to the characters without spoilers.",
};

async function ListenLibraryContent() {
  return <LibraryShelf books={await libraryBooks()} />;
}

function LibrarySkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="h-10 w-96 max-w-full rounded-full bg-paper-elevated" />
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="aspect-[2/3] rounded-[6px] bg-paper-elevated" />
        ))}
      </div>
    </div>
  );
}

export default function ListenPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader active="listen" />

      <main id="main-content" className="site-width flex-1 space-y-8 py-10 sm:py-14">
        <header className="space-y-2">
          <h1 className="font-story text-[38px] leading-[1.08] tracking-tight sm:text-[50px]">Library</h1>
          <p className="max-w-[65ch] leading-relaxed text-muted">
            Choose a chapter to read or listen to. You can switch languages at any point.
          </p>
        </header>
        <ContinueListeningBar />

        <Suspense fallback={<LibrarySkeleton />}>
          <ListenLibraryContent />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
