import type { Character, LanguageCode } from "./schema";
import { toSarvamLanguageCode } from "./languages";

export const DELIVERIES = [
  "natural", "curious", "playful", "excited", "urgent", "tense", "angry", "tender", "sad", "dry",
] as const;
export type Delivery = (typeof DELIVERIES)[number];

export const ROLES = [
  "storyteller", "young_girl", "young_boy", "lively_woman", "gentle_woman",
  "lively_man", "gentle_man", "commanding_man", "mysterious_man",
] as const;
export type VoiceRole = (typeof ROLES)[number];

// Stored only in this chapter's characters JSON. Never copy line cues to the next part.
export type RecordedCharacter = Character & { readings?: Record<number, Delivery> };

// A direction is local metadata. Only documented acoustic parameters reach Bulbul.
const directions = {
  natural: { pace: 1, pitch: 0, loudness: 1, temperature: 0.60, gap: 0 },
  curious: { pace: 1.01, pitch: 0.035, loudness: 1, temperature: 0.68, gap: -60 },
  playful: { pace: 1.04, pitch: 0.045, loudness: 1.02, temperature: 0.72, gap: -95 },
  excited: { pace: 1.06, pitch: 0.06, loudness: 1.06, temperature: 0.73, gap: -110 },
  urgent: { pace: 1.09, pitch: 0.05, loudness: 1.05, temperature: 0.70, gap: -165 },
  tense: { pace: 0.95, pitch: -0.025, loudness: 0.94, temperature: 0.65, gap: 130 },
  angry: { pace: 1.04, pitch: -0.035, loudness: 1.09, temperature: 0.72, gap: -60 },
  tender: { pace: 0.94, pitch: -0.015, loudness: 0.91, temperature: 0.55, gap: 195 },
  sad: { pace: 0.91, pitch: -0.05, loudness: 0.90, temperature: 0.54, gap: 220 },
  dry: { pace: 0.98, pitch: -0.025, loudness: 0.98, temperature: 0.49, gap: 55 },
} satisfies Record<Delivery, Record<string, number>>;

export function inferDelivery(text: string): Delivery {
  if (/[?？]["”’']?$/.test(text.trim())) return "curious";
  if (/[!！]["”’']?$/.test(text.trim())) return "excited";
  if (/(?:…|\.\.\.)["”’']?$/.test(text.trim())) return "tense";
  return "natural";
}

export function lineGap(ms: number, delivery?: Delivery) {
  if (!delivery || ms === 0) return ms;
  return Math.min(5000, Math.max(90, ms + directions[delivery].gap));
}

export function speechInput(text: string, language: LanguageCode, speaker: string, pace: number, delivery?: Delivery) {
  const base = { text, languageCode: toSarvamLanguageCode(language), speaker, pace };
  if (!delivery) return base;
  const { pitch, loudness, temperature, pace: factor } = directions[delivery];
  return {
    ...base, pitch, loudness, temperature,
    pace: Math.min(1.35, Math.max(0.75, Number((pace * factor).toFixed(2)))),
  };
}
