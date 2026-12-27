import type { Delivery } from "./performance";
import type { Character, CharacterColor, LanguageCode } from "./schema";

export interface StorySummary {
  id: string;
  title: string;
  language: LanguageCode;
  isDemo: boolean;
  characters: Character[];
  segmentCount: number;
  createdAt: string;
}

export interface SegmentItem {
  id: string;
  storyId: string;
  idx: number;
  speakerId: string;
  text: string;
  pace: number;
  pauseAfterMs: number;
  audioUrl: string | null;
  direction: Delivery;
  expressiveUrl: string | null;
  /** Set only on the listener's active, directed take. */
  delivery?: Delivery;
}

// Public recall question shape; never includes key_points (server-side only).
export interface RecallQuestionPublic {
  id: string;
  position: number;
  question: string;
}

export interface StoryDetail {
  defaultExpressive: boolean;
  slug?: string;
  id: string;
  title: string;
  language: LanguageCode;
  isDemo: boolean;
  characters: Character[];
  segments: SegmentItem[];
  recallQuestions: RecallQuestionPublic[];
  createdAt: string;
}

export function resolveCharacterColor(character: Character, fallbackIndex: number): CharacterColor {
  if (character.color) return character.color;
  if (character.id === "narrator") return "ink";
  const palette: CharacterColor[] = ["lion", "rabbit", "plum"];
  return palette[fallbackIndex % palette.length];
}

export const COLOR_VAR: Record<CharacterColor, string> = {
  ink: "var(--color-ink)",
  lion: "var(--color-lion)",
  rabbit: "var(--color-rabbit)",
  plum: "var(--color-plum)",
};

export { languageLabel, languageTag, toSarvamLanguageCode } from "./languages";
