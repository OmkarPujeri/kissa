import Link from "next/link";
import { Suspense } from "react";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";
import { StudioShowcase } from "@/components/StudioShowcase";
import { getStoryById, listDemoStories } from "@/lib/stories";
import { COLOR_VAR, languageLabel, resolveCharacterColor, type StoryDetail } from "@/lib/types";

const STEPS = [
  {
    title: "Paste or scan a page",
    body: "Drop in up to 4,000 characters, upload a PDF, or snap a photo of a book page. Sarvam Document AI extracts clean text.",
  },
  {
    title: "Listen in distinct voices",
    body: "Characters are cast automatically in Hindi, Hinglish, or English with line-by-line highlighting and instant prefetch.",
  },
  {
    title: "Ask without spoilers & remember",
    body: "Pause any line to question a character using only lines heard so far, then save a Memory Card with quick recall.",
  },
];

async function HomeContent() {
  const summaries = await listDemoStories();
  const details = (
    await Promise.all(summaries.map((s) => getStoryById(s.id)))
  ).filter((s): s is StoryDetail => s !== null);

  return (
    <>
      {/* 1. LISTEN STAGE: Inset dark showcase framed by sunlit paper */}
      <section className="max-w-6xl w-full mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
        <div
          className="rounded-[26px] bg-[#15171d] text-[#f5f3ee] px-6 sm:px-12 pt-12 pb-10 sm:pt-16 sm:pb-12 overflow-hidden"
          style={{
            boxShadow: "0 24px 60px -28px rgba(21, 23, 29, 0.45)",
          }}
        >
          <div className="max-w-2xl mx-auto text-center space-y-4 mb-10 sm:mb-12">
            <h1 className="font-story text-[42px] sm:text-[58px] leading-[1.05] tracking-[-0.02em] text-white text-balance">
              Turn any chapter into a full-cast audiobook.
            </h1>
            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-white/75 max-w-[52ch] mx-auto">
              Listen in distinct Hindi, Hinglish, and English voices. Pause any line to talk back to the characters without spoilers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 max-w-4xl mx-auto">
            {details.map((story) => {
              let n = 0;
              const estMin = Math.max(1, Math.round(story.segments.length / 7));
              const opening = story.segments[0]?.text ?? "";
              return (
                <Link
                  key={story.id}
                  href={`/story/${story.id}`}
                  className="group rounded-2xl bg-white text-[#16181d] p-5 sm:p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                  style={{ boxShadow: "0 12px 30px -16px rgba(0,0,0,0.45)" }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#60636b]">
                      <span className="font-semibold uppercase tracking-[0.06em]">
                        {languageLabel(story.language)}
                      </span>
                      <span className="tabular-nums">
                        {story.segments.length} lines · ~{estMin} min
                      </span>
                    </div>
                    <h2 className="font-story text-[22px] sm:text-[24px] leading-snug text-[#16181d] group-hover:text-brand transition-colors">
                      {story.title}
                    </h2>
                    {opening ? (
                      <p className="font-story text-[15px] leading-[1.55] text-[#555861] line-clamp-2">
                        {opening}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-black/10">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {story.characters.map((c) => {
                        const ck = resolveCharacterColor(c, n);
                        if (c.id !== "narrator") n++;
                        return (
                          <span key={c.id} className="inline-flex items-center gap-1 text-xs font-medium text-[#555861]">
                            <span
                              aria-hidden="true"
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: COLOR_VAR[ck] }}
                            />
                            {c.name}
                          </span>
                        );
                      })}
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full bg-[#15171d] text-white inline-flex items-center justify-center shrink-0 group-hover:bg-brand transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="translate-x-[1px]">
                        <polygon points="6 4 20 12 6 20 6 4" />
                      </svg>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. CREATE QUICK-STRIP: Clearly distinguished right below the Listen stage */}
      <section className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-1">
          <h2 className="font-story text-[26px] sm:text-[28px] leading-tight text-ink">
            Or bring your own chapter.
          </h2>
          <p className="text-[15px] text-muted">
            Paste text, upload a PDF, or scan a photo of a book page.
          </p>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <Link
            href="/create"
            className="w-full rounded-full bg-surface border border-border-strong pl-5 pr-2 h-14 flex items-center justify-between gap-3 hover:border-ink/40 transition-colors"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <span className="text-[15px] text-muted truncate">
              Paste a chapter or upload a PDF to cast voices…
            </span>
            <span className="h-10 px-5 rounded-full bg-accent text-accent-ink text-sm font-semibold inline-flex items-center justify-center shrink-0">
              Create
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-2 text-sm">
            <Link
              href="/create?tab=scan"
              className="font-medium text-brand hover:text-brand-hover underline underline-offset-4 transition-colors"
            >
              Try Alice in Wonderland sample PDF
            </Link>
            <Link
              href="/create"
              className="font-medium text-muted hover:text-ink underline underline-offset-4 transition-colors"
            >
              Paste story text
            </Link>
            <Link
              href="/cards"
              className="font-medium text-muted hover:text-ink underline underline-offset-4 transition-colors"
            >
              View Memory Cards
            </Link>
          </div>
        </div>
      </section>

      {/* 3. LIVE STUDIO WORKSPACE: Interactive 3-column preview */}
      <section aria-label="Interactive story studio" className="max-w-6xl w-full mx-auto px-5 sm:px-8 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div className="space-y-1">
            <h2 className="font-story text-[30px] sm:text-[34px] leading-tight tracking-[-0.015em] text-ink">
              Hear every voice before you open a chapter
            </h2>
            <p className="text-[15px] text-muted">
              Switch stories, tap any line to play cached audio, or inspect the cast.
            </p>
          </div>
          <Link
            href="/create"
            className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 transition-colors"
          >
            Cast your own book
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
        </div>

        <StudioShowcase stories={details} />
      </section>

      {/* 4. HOW IT WORKS: Quiet 3-column strip */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-14 border-t border-border scroll-mt-20"
      >
        <h2 id="how-heading" className="font-story text-[30px] sm:text-[34px] leading-tight tracking-[-0.015em] text-ink mb-8">
          How Kissa works
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map((f) => (
            <div key={f.title} className="space-y-2 border-t border-border-strong pt-5">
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
    <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 pt-8 pb-16 space-y-10" aria-busy="true">
      <div className="h-[380px] w-full rounded-[26px] bg-paper-elevated" />
      <div className="h-14 w-full rounded-full bg-surface border border-border" />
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
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, Saaras v4, and Document AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
