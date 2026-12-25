import Link from "next/link";
import { Suspense } from "react";
import { KissaMark } from "@/components/KissaMark";
import { StudioShowcase } from "@/components/StudioShowcase";
import { getStoryById, listDemoStories } from "@/lib/stories";
import type { StoryDetail } from "@/lib/types";

const FEATURES = [
  {
    title: "Multi-voice narration",
    body: "Every character speaks in a distinct Hindi, Hinglish, or English voice with automatic line highlighting.",
  },
  {
    title: "Spoiler-safe interruptions",
    body: "Pause any line to ask a character a question. Only lines up to your pause point are ever sent to the model.",
  },
  {
    title: "Chapter recall cards",
    body: "Finish a story with two quick spoken questions and save a Memory Card to revisit later.",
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
          <h1 className="font-story text-[44px] sm:text-[60px] leading-[1.06] tracking-[-0.02em] text-ink text-balance">
            Stories you can talk back to.
          </h1>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <p className="text-[17px] leading-[1.6] text-muted max-w-[44ch]">
            Characters read aloud in their own voices across Hindi, Hinglish, and English.
            Pause any line to ask a question, hear an in-character reply, and remember what you read.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            {firstStory ? (
              <Link
                href={`/story/${firstStory.id}`}
                className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-6 h-11 text-[15px] font-semibold hover:bg-accent-hover transition-colors"
              >
                Start listening
              </Link>
            ) : null}
            <a
              href="#studio"
              className="text-[15px] font-semibold text-brand hover:text-brand-hover transition-colors inline-flex items-center gap-1"
            >
              Try the live preview
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </a>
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
      <header className="sticky top-0 z-20 bg-[#fffcf6]/85 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
            <KissaMark size={32} />
            <span className="font-story text-[23px] text-ink tracking-tight">Kissa</span>
          </Link>

          <nav aria-label="Primary" className="hidden sm:flex items-center gap-2">
            <a
              href="#studio"
              className="px-3 h-10 inline-flex items-center text-sm font-medium text-ink border-b-2 border-ink"
            >
              Stories
            </a>
            <a
              href="#how-it-works"
              className="px-3 h-10 inline-flex items-center text-sm font-medium text-muted hover:text-ink transition-colors"
            >
              How it works
            </a>
          </nav>

          <a
            href="#studio"
            className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-4 h-9 text-sm font-semibold hover:bg-accent-hover transition-colors shrink-0"
          >
            Start listening
          </a>
        </div>
      </header>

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
