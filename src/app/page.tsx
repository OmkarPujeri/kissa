import Link from "next/link";
import { Suspense } from "react";
import { listDemoStories } from "@/lib/stories";
import { COLOR_VAR, languageLabel, resolveCharacterColor } from "@/lib/types";

async function DemoStoryList() {
  const stories = await listDemoStories();

  if (stories.length === 0) {
    return (
      <p className="text-muted py-6 border-t border-border">
        No stories are ready yet. Seed the demo stories to begin listening.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {stories.map((story) => {
        let nonNarratorIdx = 0;
        const estMinutes = Math.max(1, Math.round(story.segmentCount / 7));

        return (
          <li key={story.id}>
            <Link
              href={`/story/${story.id}`}
              className="group flex items-center justify-between gap-4 py-5 min-h-[72px] hover:bg-paper-elevated/60 -mx-3 px-3 rounded-lg transition-colors"
            >
              <div className="min-w-0">
                <h2 className="font-story text-[22px] sm:text-[24px] leading-snug text-ink group-hover:text-leaf transition-colors">
                  {story.title}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span>{languageLabel(story.language)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{story.segmentCount} lines (~{estMinutes} min)</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    {story.characters.map((c) => {
                      const color = resolveCharacterColor(c, nonNarratorIdx);
                      if (c.id !== "narrator") nonNarratorIdx++;
                      return (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1 text-xs"
                        >
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: COLOR_VAR[color] }}
                          />
                          {c.name}
                        </span>
                      );
                    })}
                  </span>
                </div>
              </div>

              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-leaf text-leaf-ink flex items-center justify-center shrink-0 group-hover:scale-[1.03] transition-transform"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="translate-x-[1px]">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function LibrarySkeleton() {
  return (
    <div className="divide-y divide-border border-y border-border" aria-busy="true">
      {[0, 1].map((i) => (
        <div key={i} className="py-5 flex items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="h-6 w-2/3 rounded bg-paper-elevated" />
            <div className="h-4 w-1/2 rounded bg-paper-elevated" />
          </div>
          <div className="w-11 h-11 rounded-full bg-paper-elevated shrink-0" />
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="flex-1 w-full max-w-[62ch] mx-auto px-5 py-12 sm:py-16 flex flex-col gap-10">
      <header className="space-y-2">
        <h1 className="font-story text-[40px] sm:text-[48px] leading-tight tracking-tight text-ink">
          Kissa
        </h1>
        <p className="text-[18px] text-muted leading-relaxed">
          Stories you can talk back to.
        </p>
      </header>

      <section aria-label="Ready stories">
        <Suspense fallback={<LibrarySkeleton />}>
          <DemoStoryList />
        </Suspense>
      </section>

      <footer className="text-sm text-muted">
        Tap a story to start listening with multi-voice narration.
      </footer>
    </main>
  );
}
