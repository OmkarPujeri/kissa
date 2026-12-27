import { CATALOG } from "./catalog";
import { listDemoStories } from "./stories";
import type { LibraryBook } from "@/components/BookCard";

export async function libraryBooks(): Promise<LibraryBook[]> {
  const byId = new Map((await listDemoStories()).map((story) => [story.id, story]));
  return CATALOG.flatMap((entry) => {
    const story = byId.get(entry.id);
    if (!story?.segmentCount) return [];
    return [
      {
        ...entry,
        language: story.language,
        voiceCount: story.characters.length,
        durationMin: Math.max(2, Math.round(story.segmentCount / 7)),
        segmentCount: story.segmentCount,
      },
    ];
  });
}
