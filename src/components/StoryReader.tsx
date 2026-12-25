"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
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

  const characterMap = useMemo(() => {
    const map = new Map<string, { name: string; colorVar: string }>();
    let nonNarratorIdx = 0;
    for (const c of story.characters) {
      const color = resolveCharacterColor(c, nonNarratorIdx);
      if (c.id !== "narrator") nonNarratorIdx++;
      map.set(c.id, { name: c.name, colorVar: COLOR_VAR[color] });
    }
    return map;
  }, [story.characters]);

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

  const currentSeg = story.segments[queue.currentIndex];
  const activeMeta = (currentSeg && characterMap.get(currentSeg.speakerId)) ?? {
    name: currentSeg?.speakerId ?? "Narrator",
    colorVar: "var(--ink)",
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-10 bg-paper/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-[66ch] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex-1 flex items-center justify-start min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] pr-2 text-sm font-medium text-muted hover:text-ink transition-colors shrink-0"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span className="hidden sm:inline">Library</span>
            </Link>
          </div>

          <div className="min-w-0 text-center shrink">
            <h1 className="font-story text-[18px] sm:text-[20px] leading-tight text-ink truncate">
              {story.title}
            </h1>
            <p className="text-xs text-muted truncate">
              {languageLabel(story.language)}
            </p>
          </div>

          <div className="flex-1 flex items-center justify-end gap-1.5 min-w-0" aria-label={`Cast for ${story.title}`}>
            {story.characters.map((c) => {
              const meta = characterMap.get(c.id);
              const isCurrent = currentSeg?.speakerId === c.id;
              return (
                <span
                  key={c.id}
                  title={c.name}
                  className="rounded-full transition-transform"
                  style={{
                    width: isCurrent ? "10px" : "8px",
                    height: isCurrent ? "10px" : "8px",
                    backgroundColor: meta?.colorVar ?? "var(--ink)",
                    opacity: isCurrent ? 1 : 0.4,
                  }}
                />
              );
            })}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <ScriptView
          characters={story.characters}
          segments={story.segments}
          currentIndex={queue.currentIndex}
          isPlaying={queue.status === "playing"}
          onSelectSegment={queue.seekTo}
        />
      </main>

      <PlayerDock
        currentIndex={queue.currentIndex}
        totalSegments={story.segments.length}
        currentSpeakerName={activeMeta.name}
        currentSpeakerColor={activeMeta.colorVar}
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
