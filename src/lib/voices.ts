import type { Archetype, Character, LanguageCode } from "./schema";

// Verified Bulbul v4 Flash persona IDs from docs.sarvam.ai (25 Dec 2026).
// The server maps archetype + language to a persona; never let an LLM choose a voice ID.
const EN_VOICES: Record<Archetype, string> = {
  narrator_hi: "aparna_en_edtech",
  narrator_en: "aparna_en_edtech",
  lion_hi: "shubh_en_audiobook",
  rabbit_hi: "aditi_en_stories",
  bright_female: "sanchita_en_companion",
  calm_female: "simran_en_customer",
  warm_male: "shubh_en_audiobook",
  bright_male: "rustom_en_suspense",
};

const HI_VOICES: Record<Archetype, string> = {
  narrator_hi: "anand_hi_documentary",
  narrator_en: "anand_hi_documentary",
  lion_hi: "shubh_hi_stories_dramatic",
  rabbit_hi: "ashok_hi_news",
  bright_female: "sanchita_hi_edtech",
  calm_female: "simran_hi_narration",
  warm_male: "shubh_enhi_companion",
  bright_male: "ashok_hi_character",
};

const MR_VOICES: Record<Archetype, string> = {
  narrator_hi: "mrunal_mr_narration",
  narrator_en: "mrunal_mr_narration",
  lion_hi: "nilesh_mr_conversation",
  rabbit_hi: "ishita_mr_conversational",
  bright_female: "ishita_mr_conversational",
  calm_female: "neha_mr_narration",
  warm_male: "soham_mr_narration",
  bright_male: "mukul_mr_stories",
};

const HINGLISH_VOICES: Record<Archetype, string> = {
  narrator_hi: "anand_hi_documentary",
  narrator_en: "anand_hi_documentary",
  lion_hi: "shubh_enhi_companion",
  rabbit_hi: "sanchita_enhi_companion",
  bright_female: "sanchita_enhi_companion",
  calm_female: "simran_enhi_companion",
  warm_male: "shubh_enhi_companion",
  bright_male: "ashok_hi_character",
};

// Keep the original two demo casts on the exact voices their cached audio was built with.
const DEMO_VOICE_OVERRIDES: Record<string, string> = {
  "lion-and-rabbit:narrator": "anand_hi_documentary",
  "lion-and-rabbit:lion": "shubh_enhi_companion",
  "lion-and-rabbit:rabbit": "ashok_hi_news",
  "mystery:narrator": "aparna_en_edtech",
  "mystery:tara": "sanchita_en_companion",
  "mystery:devi": "simran_en_customer",
  "hound-baskervilles:narrator": "aparna_en_edtech",
  "hound-baskervilles:watson": "shubh_en_audiobook",
  "hound-baskervilles:mortimer": "rustom_en_suspense",
  "hound-baskervilles:sherlock": "varun_en_suspense",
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

  const table =
    language === "mr-IN"
      ? MR_VOICES
      : language === "hinglish"
        ? HINGLISH_VOICES
        : language === "hi-IN"
          ? HI_VOICES
          : EN_VOICES;
  return table[character.archetype] ?? (language === "en-IN" ? "aparna_en_edtech" : "anand_hi_documentary");
}
