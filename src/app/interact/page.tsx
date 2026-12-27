import type { Metadata } from "next";
import { Suspense } from "react";
import { InteractShowcase } from "@/components/InteractShowcase";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { CATALOG } from "@/lib/catalog";
import { listDemoStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Ask a character",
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
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader active="interact" />

      <main id="main-content" className="site-width flex-1 space-y-8 py-10 sm:py-14">
        <header className="space-y-2">
          <h1 className="font-story text-[38px] leading-[1.08] tracking-tight sm:text-[50px]">
            Ask a character
          </h1>
          <p className="max-w-[65ch] leading-relaxed text-muted">
            Choose an example, then open the story to ask your own question by voice or text.
          </p>
        </header>
        <Suspense
          fallback={
            <div className="h-[420px] rounded-[24px] border border-border bg-surface" aria-busy="true" />
          }
        >
          <InteractContent />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
