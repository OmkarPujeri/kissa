import Link from "next/link";
import { Suspense } from "react";
import { HeroPreview } from "@/components/HeroPreview";
import { KissaMark } from "@/components/KissaMark";
import { getStoryById, listDemoStories } from "@/lib/stories";
import { COLOR_VAR, languageLabel, resolveCharacterColor } from "@/lib/types";

const HOW_IT_WORKS = [
  {
    title: "Every character has a voice",
    body: "Narration and dialogue play seamlessly in distinct Hindi, Hinglish, and English voices, highlighting each line as it is spoken.",
  },
  {
    title: "Interrupt without spoilers",
    body: "Ask a character anything mid-story. The server sends only the lines up to your pause point so nothing ahead can leak.",
  },
  {
    title: "Remember what you heard",
    body: "At the end of a chapter, answer two quick spoken questions to save a Memory Card you can revisit later.",
  },
];

async function HomeContent() {
  const stories = await listDemoStories();
  const details = await Promise.all(stories.map((s) => getStoryById(s.id)));

  const firstStory = stories[0] ?? null;
  const firstDetail = details[0] ?? null;

  const previewLines =
    firstDetail && firstStory
      ? firstDetail.segments
          .filter((s) => s.idx === 0 || s.idx === 1 || s.idx === 3)
          .slice(0, 3)
          .map((seg) => {
            let nonNarratorIdx = 0;
            const char = firstStory.characters.find((c) => c.id === seg.speakerId);
            for (const c of firstStory.characters) {
              if (c.id === seg.speakerId) break;
              if (c.id !== "narrator") nonNarratorIdx++;
            }
            const color = char ? resolveCharacterColor(char, nonNarratorIdx) : "ink";
            return {
              speakerName: char?.name ?? seg.speakerId,
              speakerColor: COLOR_VAR[color],
              text: seg.text,
              audioUrl: seg.audioUrl,
            };
          })
      : [];

  return (
    <>
      <section className="max-w-5xl w-full mx-auto px-5 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="font-story text-[42px] sm:text-[56px] leading-[1.08] tracking-[-0.02em] text-ink text-balance">
            Stories you can talk back to.
          </h1>
          <p className="text-[18px] leading-[1.6] text-muted max-w-[46ch]">
            Characters read aloud in their own voices across Hindi, Hinglish, and English.
            Pause any line to ask a question, hear an in-character reply, and keep what you read.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {firstStory ? (
              <Link
                href={`/story/${firstStory.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-leaf text-leaf-ink px-6 h-12 text-[15px] font-semibold hover:bg-leaf-hover transition-colors"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[1px]">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                Start Listening
              </Link>
            ) : null}
            <a
              href="#stories"
              className="inline-flex items-center justify-center rounded-full border border-border-strong bg-surface text-ink px-5 h-12 text-[15px] font-semibold hover:bg-paper-elevated transition-colors"
            >
              Browse Stories
            </a>
          </div>
          <p className="text-xs text-muted">
            No sign-up required. Instant playback with pre-cached demo audio.
          </p>
        </div>

        <div className="lg:col-span-6">
          {firstStory && previewLines.length > 0 ? (
            <HeroPreview story={firstStory} lines={previewLines} />
          ) : null}
        </div>
      </section>

      <section
        id="stories"
        aria-labelledby="stories-heading"
        className="max-w-5xl w-full mx-auto px-5 sm:px-8 py-14 sm:py-16 border-t border-border scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="space-y-1">
            <h2 id="stories-heading" className="font-story text-[30px] sm:text-[34px] leading-tight tracking-[-0.015em] text-ink">
              Ready to listen
            </h2>
            <p className="text-[15px] text-muted">
              Pick a short story to hear multi-voice narration in action.
            </p>
          </div>
          <span className="text-sm text-muted tabular-nums">
            {stories.length} {stories.length === 1 ? "story" : "stories"}
          </span>
        </div>

        {stories.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-8 text-muted">
            No stories are ready yet. Seed the demo stories to begin listening.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stories.map((story, idx) => {
              const detail = details[idx];
              const opening = detail?.segments[0]?.text ?? "";
              const estMinutes = Math.max(1, Math.round(story.segmentCount / 7));
              let nonNarratorIdx = 0;

              return (
                <Link
                  key={story.id}
                  href={`/story/${story.id}`}
                  className="group rounded-2xl border border-border bg-surface p-6 flex flex-col justify-between gap-6 hover:border-border-strong transition-colors"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-leaf bg-leaf-soft rounded-full px-3 py-1">
                        {languageLabel(story.language)}
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        {story.segmentCount} lines · ~{estMinutes} min
                      </span>
                    </div>

                    <h3 className="font-story text-[25px] leading-snug text-ink group-hover:text-leaf transition-colors">
                      {story.title}
                    </h3>

                    {opening ? (
                      <p className="font-story text-[16px] leading-[1.6] text-muted line-clamp-2">
                        {opening}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {story.characters.map((c) => {
                        const color = resolveCharacterColor(c, nonNarratorIdx);
                        if (c.id !== "narrator") nonNarratorIdx++;
                        return (
                          <span key={c.id} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                            <span
                              aria-hidden="true"
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: COLOR_VAR[color] }}
                            />
                            {c.name}
                          </span>
                        );
                      })}
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:text-leaf transition-colors shrink-0">
                      Listen
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="max-w-5xl w-full mx-auto px-5 sm:px-8 py-14 sm:py-16 border-t border-border scroll-mt-20"
      >
        <h2 id="how-heading" className="font-story text-[30px] sm:text-[34px] leading-tight tracking-[-0.015em] text-ink mb-8">
          How it works
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.title} className="space-y-2 border-t border-border-strong pt-5">
              <h3 className="text-[17px] font-semibold text-ink">{item.title}</h3>
              <p className="text-[15px] leading-[1.6] text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="max-w-5xl w-full mx-auto px-5 sm:px-8 pt-12 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10" aria-busy="true">
      <div className="lg:col-span-6 space-y-5">
        <div className="h-14 w-4/5 rounded-lg bg-paper-elevated" />
        <div className="h-6 w-full rounded bg-paper-elevated" />
        <div className="h-6 w-2/3 rounded bg-paper-elevated" />
        <div className="h-12 w-44 rounded-full bg-paper-elevated" />
      </div>
      <div className="lg:col-span-6 h-80 rounded-2xl bg-paper-elevated" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-20 bg-paper/92 backdrop-blur-sm border-b border-border">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
            <KissaMark size={28} />
            <span className="font-story text-[22px] text-ink tracking-tight">Kissa</span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
            <a
              href="#stories"
              className="px-3 h-10 inline-flex items-center text-sm font-medium text-muted hover:text-ink rounded-lg transition-colors"
            >
              Stories
            </a>
            <a
              href="#how-it-works"
              className="px-3 h-10 inline-flex items-center text-sm font-medium text-muted hover:text-ink rounded-lg transition-colors"
            >
              How it works
            </a>
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeContent />
        </Suspense>
      </main>

      <footer className="border-t border-border mt-8">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted">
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
