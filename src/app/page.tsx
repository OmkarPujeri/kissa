import Link from "next/link";
import { Suspense } from "react";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";
import { StudioShowcase } from "@/components/StudioShowcase";
import { getStoryById, listDemoStories } from "@/lib/stories";
import type { StoryDetail } from "@/lib/types";

const FEATURES = [
  {
    title: "Paste or scan a page",
    body: "Drop in up to 4,000 characters, upload a PDF, or snap a photo of a book page. Sarvam Document AI extracts clean reading-order text.",
  },
  {
    title: "Listen in distinct voices",
    body: "Every character is cast automatically in Hindi, Hinglish, or English with line-by-line highlighting and instant prefetch.",
  },
  {
    title: "Ask without spoilers & remember",
    body: "Pause any line to question a character using only lines heard so far, then finish with quick recall and a saved Memory Card.",
  },
];

async function HomeContent() {
  const summaries = await listDemoStories();
  const details = (
    await Promise.all(summaries.map((s) => getStoryById(s.id)))
  ).filter((s): s is StoryDetail => s !== null);

  const firstStory = details[0];

  return (
    <>
      <section className="max-w-6xl w-full mx-auto px-5 sm:px-8 pt-10 pb-10 sm:pt-14 sm:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7">
          <h1 className="font-story text-[42px] sm:text-[58px] leading-[1.06] tracking-[-0.02em] text-ink text-balance">
            Turn any chapter into a full-cast audiobook.
          </h1>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <p className="text-[17px] leading-[1.6] text-muted max-w-[44ch]">
            Paste text or scan a book page. Characters read it aloud in Hindi, Hinglish, or English,
            and you can pause any line to ask questions without spoilers.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/create"
              className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-6 h-11 text-[15px] font-semibold hover:bg-accent-hover transition-colors"
            >
              Create audiobook
            </Link>
            <Link
              href="/create?tab=scan"
              className="text-[15px] font-semibold text-brand hover:text-brand-hover transition-colors inline-flex items-center gap-1"
            >
              Try sample PDF
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Interactive story preview" className="max-w-6xl w-full mx-auto px-5 sm:px-8 pb-14">
        <StudioShowcase stories={details} />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm text-muted">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] border border-dashed border-border-strong rounded-full px-3 py-0.5">
            Live demo
          </span>
          {firstStory ? (
            <Link
              href={`/story/${firstStory.id}`}
              className="font-medium text-brand hover:text-brand-hover transition-colors"
            >
              Open full reader
            </Link>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Quick ways to try Kissa"
        className="max-w-6xl w-full mx-auto px-5 sm:px-8 pb-14 grid grid-cols-1 md:grid-cols-2 gap-5"
      >
        <Link
          href="/create?tab=scan"
          className="group rounded-[20px] bg-surface border border-border p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-border-strong transition-colors"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="inline-flex items-center text-[11px] font-semibold uppercase tracking-[0.06em] text-brand bg-[#f9ebe7] rounded-full px-3 py-1">
              Sample PDF included
            </span>
            <h2 className="font-story text-[26px] leading-snug text-ink group-hover:text-brand transition-colors">
              Alice in Wonderland, Chapter I
            </h2>
            <p className="text-[15px] leading-relaxed text-muted">
              Try Sarvam Document AI in one click. Scan the included classic book page and turn it into a multi-voice audiobook.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:text-brand transition-colors">
            Open in scanner
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </span>
        </Link>

        <Link
          href="/cards"
          className="group rounded-[20px] bg-surface border border-border p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-border-strong transition-colors"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="inline-flex items-center text-[11px] font-semibold uppercase tracking-[0.06em] text-muted bg-paper-elevated border border-border rounded-full px-3 py-1">
              Saved locally
            </span>
            <h2 className="font-story text-[26px] leading-snug text-ink group-hover:text-brand transition-colors">
              Memory Cards
            </h2>
            <p className="text-[15px] leading-relaxed text-muted">
              Finish any story with two quick spoken recall questions to save what stuck and revisit missed details later.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:text-brand transition-colors">
            View your cards
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </span>
        </Link>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-14 border-t border-border scroll-mt-20"
      >
        <h2 id="how-heading" className="font-story text-[30px] sm:text-[34px] leading-tight tracking-[-0.015em] text-ink mb-8">
          What makes Kissa different
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl bg-surface border border-border p-6 space-y-2"
            >
              <h3 className="text-[17px] font-semibold text-ink">{f.title}</h3>
              <p className="text-[15px] leading-[1.6] text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 pt-12 pb-16 space-y-10" aria-busy="true">
      <div className="h-20 w-2/3 rounded-xl bg-paper-elevated" />
      <div className="h-[440px] w-full rounded-[24px] bg-surface border border-border" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col text-ink">
      <SiteHeader active="stories" />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeContent />
        </Suspense>
      </main>

      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted">
          <div className="inline-flex items-center gap-2">
            <KissaMark size={20} />
            <span className="font-medium text-ink">Kissa</span>
          </div>
          <p>
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, and Saaras v4.
          </p>
        </div>
      </footer>
    </div>
  );
}
