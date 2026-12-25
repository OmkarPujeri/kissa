import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InteractShowcase } from "@/components/InteractShowcase";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";
import { CATALOG } from "@/lib/catalog";
import { listDemoStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Interact: Talk to Any Story Without Spoilers | Kissa",
  description:
    "Pause any audiobook to ask characters questions by voice in English, Hindi, Hinglish, or Marathi without spoiling what happens next.",
};

async function InteractContent() {
  const summaries = await listDemoStories();
  const validIds = new Set(summaries.map((s) => s.id));
  const storyIdBySlug: Record<string, string> = {};
  for (const entry of CATALOG) {
    if (validIds.has(entry.id)) {
      storyIdBySlug[entry.slug] = entry.id;
    }
  }

  return <InteractShowcase storyIdBySlug={storyIdBySlug} />;
}

export default function InteractPage() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <SiteHeader active="interact" />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8 sm:py-10"
      >
        <div className="max-w-3xl space-y-2.5">
          <h1 className="hero-enter font-story text-[38px] leading-[1.03] tracking-[-0.02em] text-ink sm:text-[48px]">
            Stories you can talk back to, without spoilers.
          </h1>
          <p className="hero-enter-delay-1 max-w-[56ch] text-[15.5px] leading-[1.65] text-muted">
            Listening does not have to be passive. Pause at any paragraph to ask a character why
            they acted a certain way, clarify a detail in English, Hindi, Hinglish, or Marathi, and
            save a Chapter Memory Card.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-[420px] rounded-2xl border border-border bg-surface/60" aria-busy="true" />
          }
        >
          <InteractContent />
        </Suspense>

        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-border-strong bg-surface/80 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1.5">
            <h2 className="font-story text-[28px] leading-tight text-ink">
              Ready to try it inside a real chapter?
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Open any book from the library or upload your own PDF to talk with its cast.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/listen"
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Browse Library
            </Link>
            <Link
              href="/create"
              className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong px-5 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-white/5"
            >
              Create Audiobook
            </Link>
          </div>
        </section>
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
