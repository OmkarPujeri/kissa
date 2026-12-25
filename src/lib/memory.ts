import type { Character, LanguageCode } from "./schema";

const POSITION_PREFIX = "kissa:position:";
const CARDS_KEY = "kissa:cards";
const MY_CHAPTERS_KEY = "kissa:my-chapters";
const SESSIONS_KEY = "kissa:sessions";
const BOOKS_KEY = "kissa:books";
const GOAL_KEY = "kissa:reading-goal-2027";

export interface ReaderSession {
  storyId: string;
  title: string;
  author?: string;
  coverImage?: string;
  lastSegmentIndex: number;
  totalSegments: number;
  activeLanguage: LanguageCode;
  voiceOverrides: Record<string, string>;
  paceOverrides: Record<string, number>;
  updatedAt: string;
}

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
  bookId?: string;
  partCount?: number;
}

export interface MultiPartBookPart {
  index: number;
  label: string;
  /** Raw source text; cleared once storyId is generated to keep localStorage lean. */
  text: string;
  storyId: string | null;
  segmentCount: number | null;
}

export interface MultiPartBook {
  bookId: string;
  title: string;
  language: LanguageCode;
  characters: Character[];
  parts: MultiPartBookPart[];
  createdAt: string;
}

export interface ReadingGoalData {
  year: number;
  targetBooks: number;
  completedDays: string[];
  completedStoryIds: string[];
}

export interface ReadingProgressSnapshot {
  year: number;
  targetBooks: number;
  completedCount: number;
  streakDays: number;
  activeToday: boolean;
  cardsCount: number;
  avgRecallPct: number | null;
}

function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeStreak(days: string[]): { streakDays: number; activeToday: boolean } {
  const set = new Set(days);
  const today = new Date();
  const todayKey = localDayKey(today);
  const activeToday = set.has(todayKey);

  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!activeToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (set.has(localDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { streakDays: streak, activeToday };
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
    recordReadingActivity(card.storyId);
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function loadReadingGoal(): ReadingGoalData {
  const fallback: ReadingGoalData = {
    year: 2027,
    targetBooks: 12,
    completedDays: [],
    completedStoryIds: [],
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(GOAL_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ReadingGoalData>;
    return {
      year: 2027,
      targetBooks:
        typeof parsed.targetBooks === "number" && parsed.targetBooks >= 1 && parsed.targetBooks <= 100
          ? Math.round(parsed.targetBooks)
          : 12,
      completedDays: Array.isArray(parsed.completedDays)
        ? parsed.completedDays.filter((d): d is string => typeof d === "string")
        : [],
      completedStoryIds: Array.isArray(parsed.completedStoryIds)
        ? parsed.completedStoryIds.filter((s): s is string => typeof s === "string")
        : [],
    };
  } catch {
    return fallback;
  }
}

export function saveReadingGoalTarget(targetBooks: number): ReadingGoalData {
  const current = loadReadingGoal();
  const next: ReadingGoalData = {
    ...current,
    targetBooks: Math.max(1, Math.min(100, Math.round(targetBooks))),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GOAL_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  }
  return next;
}

export function recordReadingActivity(storyId?: string): ReadingGoalData {
  const current = loadReadingGoal();
  const today = localDayKey();
  const completedDays = current.completedDays.includes(today)
    ? current.completedDays
    : [...current.completedDays, today].slice(-400);
  const completedStoryIds =
    storyId && !current.completedStoryIds.includes(storyId)
      ? [...current.completedStoryIds, storyId].slice(-200)
      : current.completedStoryIds;

  const next: ReadingGoalData = {
    ...current,
    completedDays,
    completedStoryIds,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GOAL_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  }
  return next;
}

export function loadReadingProgress(): ReadingProgressSnapshot {
  const goal = loadReadingGoal();
  const cards = loadMemoryCards();
  const allCompleted = new Set<string>([
    ...goal.completedStoryIds,
    ...cards.map((c) => c.storyId),
  ]);
  const allDays = new Set<string>(goal.completedDays);
  for (const card of cards) {
    if (card.savedAt) {
      const dt = new Date(card.savedAt);
      if (!Number.isNaN(dt.getTime())) allDays.add(localDayKey(dt));
    }
  }

  const { streakDays, activeToday } = computeStreak(Array.from(allDays));
  const totalRemembered = cards.reduce((sum, c) => sum + c.remembered.length, 0);
  const totalPoints = cards.reduce((sum, c) => sum + c.remembered.length + c.missed.length, 0);

  return {
    year: goal.year,
    targetBooks: goal.targetBooks,
    completedCount: allCompleted.size,
    streakDays,
    activeToday,
    cardsCount: cards.length,
    avgRecallPct: totalPoints > 0 ? Math.round((totalRemembered / totalPoints) * 100) : null,
  };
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

export function loadMultiPartBooks(): MultiPartBook[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MultiPartBook[]) : [];
  } catch {
    return [];
  }
}

export function saveMultiPartBook(book: MultiPartBook): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadMultiPartBooks().filter((b) => b.bookId !== book.bookId);
    const updated = [book, ...existing].slice(0, 8);
    window.localStorage.setItem(BOOKS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function findMultiPartBookByStoryId(storyId: string): {
  book: MultiPartBook;
  partIndex: number;
} | null {
  const books = loadMultiPartBooks();
  for (const book of books) {
    const partIndex = book.parts.findIndex((p) => p.storyId === storyId);
    if (partIndex !== -1) {
      return { book, partIndex };
    }
  }
  return null;
}

export function updateMultiPartBookPart(params: {
  bookId: string;
  partIndex: number;
  storyId: string;
  segmentCount: number;
  characters: Character[];
}): MultiPartBook | null {
  const books = loadMultiPartBooks();
  const target = books.find((b) => b.bookId === params.bookId);
  if (!target) return null;

  const updatedParts = target.parts.map((part) =>
    part.index === params.partIndex
      ? {
          ...part,
          storyId: params.storyId,
          segmentCount: params.segmentCount,
          // Free raw source text once generated in Supabase
          text: "",
        }
      : part,
  );

  // Merge shared cast while preserving earlier character definitions first
  const mergedChars = new Map<string, Character>();
  for (const c of target.characters) mergedChars.set(c.id, c);
  for (const c of params.characters) {
    if (!mergedChars.has(c.id)) mergedChars.set(c.id, c);
  }

  const nextBook: MultiPartBook = {
    ...target,
    characters: Array.from(mergedChars.values()),
    parts: updatedParts,
  };
  saveMultiPartBook(nextBook);
  return nextBook;
}

export function removeMultiPartBook(bookId: string): void {
  if (typeof window === "undefined") return;
  try {
    const updated = loadMultiPartBooks().filter((b) => b.bookId !== bookId);
    window.localStorage.setItem(BOOKS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function loadRecentSessions(limit = 5): ReaderSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as ReaderSession[])
      .filter((s) => s && typeof s.storyId === "string" && typeof s.title === "string")
      .slice(0, limit);
  } catch {
    return [];
  }
}

export function loadReaderSession(storyId: string): ReaderSession | null {
  return loadRecentSessions(20).find((s) => s.storyId === storyId) ?? null;
}

export function saveReaderSession(session: ReaderSession): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRecentSessions(20).filter((s) => s.storyId !== session.storyId);
    const updated = [session, ...existing].slice(0, 12);
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}

export function clearReaderSession(storyId: string): void {
  if (typeof window === "undefined") return;
  try {
    const updated = loadRecentSessions(20).filter((s) => s.storyId !== storyId);
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota / privacy mode failures
  }
}
