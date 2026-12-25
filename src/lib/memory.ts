import type { LanguageCode } from "./schema";

const POSITION_PREFIX = "kissa:position:";
const CARDS_KEY = "kissa:cards";
const MY_CHAPTERS_KEY = "kissa:my-chapters";

export interface MemoryCardData {
  storyId: string;
  storyTitle: string;
  savedAt: string;
  remembered: string[];
  missed: string[];
}

export interface MyChapterEntry {
  storyId: string;
  title: string;
  language: LanguageCode;
  segmentCount: number;
  characterNames: string[];
  createdAt: string;
}

export function loadSavedPosition(storyId: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(`${POSITION_PREFIX}${storyId}`);
    if (raw === null) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function savePosition(storyId: string, index: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${POSITION_PREFIX}${storyId}`, String(Math.max(0, index)));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function loadMemoryCards(): MemoryCardData[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MemoryCardData[]) : [];
  } catch {
    return [];
  }
}

export function loadMemoryCardForStory(storyId: string): MemoryCardData | null {
  const cards = loadMemoryCards();
  return cards.find((c) => c.storyId === storyId) ?? null;
}

export function saveMemoryCard(card: MemoryCardData): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadMemoryCards().filter((c) => c.storyId !== card.storyId);
    const updated = [card, ...existing].slice(0, 50);
    window.localStorage.setItem(CARDS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function loadMyChapters(): MyChapterEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MY_CHAPTERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MyChapterEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveMyChapter(chapter: MyChapterEntry): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadMyChapters().filter((c) => c.storyId !== chapter.storyId);
    const updated = [chapter, ...existing].slice(0, 30);
    window.localStorage.setItem(MY_CHAPTERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function removeMyChapter(storyId: string): void {
  if (typeof window === "undefined") return;
  try {
    const updated = loadMyChapters().filter((c) => c.storyId !== storyId);
    window.localStorage.setItem(MY_CHAPTERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}
