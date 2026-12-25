import type { Archetype, Character, LanguageCode } from "./schema";

export interface VoiceOption {
  id: string;
  label: string;
  tone: string;
}

// Curated Bulbul v4 Flash persona catalog per language for Director Controls.
// The server validates every client-supplied speaker against this allowlist.
export const VOICE_CATALOG: Record<LanguageCode, VoiceOption[]> = {
  "en-IN": [
    { id: "aparna_en_edtech", label: "Aparna", tone: "Warm narrator" },
    { id: "shubh_en_audiobook", label: "Shubh", tone: "Rich audiobook" },
    { id: "aditi_en_stories", label: "Aditi", tone: "Expressive story" },
    { id: "sanchita_en_companion", label: "Sanchita", tone: "Bright dialogue" },
    { id: "simran_en_customer", label: "Simran", tone: "Calm studio" },
    { id: "rustom_en_suspense", label: "Rustom", tone: "Dramatic suspense" },
    { id: "varun_en_suspense", label: "Varun", tone: "Deep mystery" },
  ],
  "hi-IN": [
    { id: "anand_hi_documentary", label: "Anand", tone: "Warm narrator" },
    { id: "shubh_hi_stories_dramatic", label: "Shubh", tone: "Dramatic stories" },
    { id: "ashok_hi_news", label: "Ashok", tone: "Crisp character" },
    { id: "ashok_hi_character", label: "Ashok (Drama)", tone: "Expressive male" },
    { id: "sanchita_hi_edtech", label: "Sanchita", tone: "Bright female" },
    { id: "simran_hi_narration", label: "Simran", tone: "Calm narration" },
    { id: "shubh_enhi_companion", label: "Shubh (Warm)", tone: "Conversational" },
  ],
  "mr-IN": [
    { id: "mrunal_mr_narration", label: "Mrunal", tone: "Warm narrator" },
    { id: "soham_mr_narration", label: "Soham", tone: "Classic male" },
    { id: "ishita_mr_conversational", label: "Ishita", tone: "Bright dialogue" },
    { id: "neha_mr_narration", label: "Neha", tone: "Calm narration" },
    { id: "nilesh_mr_conversation", label: "Nilesh", tone: "Bold character" },
    { id: "mukul_mr_stories", label: "Mukul", tone: "Storyteller" },
  ],
  hinglish: [
    { id: "anand_hi_documentary", label: "Anand", tone: "Warm narrator" },
    { id: "shubh_enhi_companion", label: "Shubh", tone: "Natural Hinglish" },
    { id: "sanchita_enhi_companion", label: "Sanchita", tone: "Bright Hinglish" },
    { id: "simran_enhi_companion", label: "Simran", tone: "Calm Hinglish" },
    { id: "ashok_hi_character", label: "Ashok", tone: "Expressive male" },
    { id: "ashok_hi_news", label: "Ashok (Crisp)", tone: "Clear voice" },
  ],
};

const ALL_ALLOWED_VOICE_IDS = new Set<string>(
  Object.values(VOICE_CATALOG).flatMap((list) => list.map((v) => v.id)),
);

export function isAllowedVoice(voiceId: string): boolean {
  return ALL_ALLOWED_VOICE_IDS.has(voiceId);
}

// Verified Bulbul v4 Flash persona IDs from docs.sarvam.ai.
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

// Keep the original demo casts on the exact voices their cached audio was built with.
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
