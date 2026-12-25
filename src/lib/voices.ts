import type { Archetype, Character, LanguageCode } from "./schema";

// Verified Bulbul v4 Flash persona IDs from docs/DESIGN.md §6.
// The server always maps an archetype to a persona — never let an LLM choose a voice ID.
const ARCHETYPE_TO_VOICE: Record<Archetype, string> = {
  narrator_hi: "anand_hi_documentary",
  lion_hi: "shubh_enhi_companion",
  rabbit_hi: "ashok_hi_news",
  narrator_en: "aparna_en_edtech",
  bright_female: "sanchita_en_companion",
  calm_female: "simran_en_customer",
  warm_male: "shubh_enhi_companion",
  bright_male: "ashok_hi_news",
};

const DEMO_VOICE_OVERRIDES: Record<string, string> = {
  "lion-and-rabbit:narrator": "anand_hi_documentary",
  "lion-and-rabbit:lion": "shubh_enhi_companion",
  "lion-and-rabbit:rabbit": "ashok_hi_news",
  "mystery:narrator": "aparna_en_edtech",
};

export function resolveVoice(
  character: Pick<Character, "id" | "archetype">,
  language: LanguageCode,
  storySlug?: string,
): string {
  if (storySlug) {
    const override = DEMO_VOICE_OVERRIDES[`${storySlug}:${character.id}`];
    if (override) return override;
  }
  return (
    ARCHETYPE_TO_VOICE[character.archetype] ??
    (language === "hi-IN" ? "anand_hi_documentary" : "aparna_en_edtech")
  );
}
