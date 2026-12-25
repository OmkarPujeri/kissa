"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PlayerDock } from "@/components/PlayerDock";
import { ScriptView } from "@/components/ScriptView";
import { useAudioQueue } from "@/hooks/useAudioQueue";
import { COLOR_VAR, languageLabel, resolveCharacterColor, type StoryDetail } from "@/lib/types";

interface StoryReaderProps {
  story: StoryDetail;
}

export function StoryReader({ story }: StoryReaderProps) {
  const queue = useAudioQueue({
    storyId: story.id,
    segments: story.segments,
  });
  const { togglePlay } = queue;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "button" || tag === "a") return;
      e.preventDefault();
      togglePlay();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay]);

  let nonNarratorIdx = 0;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-10 bg-paper/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-[62ch] mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] pr-3 text-sm font-medium text-muted hover:text-ink shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="truncate max-w-[48vw] sm:max-w-[260px] text-ink font-semibold">
              {story.title}
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0" aria-label={`Cast for ${story.title}`}>
            <span className="hidden sm:inline text-xs text-muted mr-1">
              {languageLabel(story.language)}
            </span>
            {story.characters.map((c) => {
              const color = resolveCharacterColor(c, nonNarratorIdx);
              if (c.id !== "narrator") nonNarratorIdx++;
              return (
                <span
                  key={c.id}
                  title={c.name}
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLOR_VAR[color] }}
                />
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <ScriptView
          characters={story.characters}
          segments={story.segments}
          currentIndex={queue.currentIndex}
          isActive={queue.status === "playing" || queue.status === "loading"}
          onSelectSegment={queue.seekTo}
        />
      </main>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        status={queue.status}
        error={queue.error}
        hasSavedResume={queue.hasSavedResume}
        onTogglePlay={queue.togglePlay}
        onPrev={() => queue.seekTo(queue.currentIndex - 1)}
        onNext={() => queue.seekTo(queue.currentIndex + 1)}
      />
    </div>
  );
}
