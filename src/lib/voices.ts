import type { VoiceRole } from "./performance";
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
    { id: "nupur_en_kids", label: "Nupur", tone: "Youthful and light" },
    { id: "ishita_en_stories", label: "Ishita", tone: "Expressive stories" },
    { id: "chandrika_en_stories", label: "Chandrika", tone: "Soft and romantic" },
    { id: "dev_en_conversational", label: "Dev", tone: "Conversational" },
    { id: "deven_en_conversation", label: "Deven", tone: "Natural dialogue" },
    { id: "simran_en_narration", label: "Simran", tone: "Smooth narration" },
    { id: "sarang_en_narration", label: "Sarang", tone: "Deep narration" },
    { id: "roopa_en_conversational", label: "Roopa", tone: "Easy conversation" },
    { id: "aparna_en_edtech", label: "Aparna", tone: "Clear tutor" },
    { id: "shubh_en_audiobook", label: "Shubh", tone: "Rich audiobook" },
    { id: "aditi_en_stories", label: "Aditi", tone: "Expressive story" },
    { id: "sanchita_en_companion", label: "Sanchita", tone: "Bright dialogue" },
    { id: "simran_en_customer", label: "Simran", tone: "Customer care" },
    { id: "rustom_en_suspense", label: "Rustom", tone: "Dramatic suspense" },
    { id: "varun_en_suspense", label: "Varun", tone: "Deep mystery" },
  ],
  "hi-IN": [
    { id: "roopa_hi_narration", label: "Roopa", tone: "Warm narration" },
    { id: "kunal_hi_kids", label: "Kunal", tone: "Gentle and soft" },
    { id: "chhavi_hi_kids", label: "Chhavi", tone: "Young and energetic" },
    { id: "ritu_hi_kids", label: "Ritu", tone: "Playful" },
    { id: "advait_hi_character", label: "Advait", tone: "Lively character" },
    { id: "shubh_hi_stories_mixed", label: "Shubh", tone: "Storyteller" },
    { id: "mukul_hi_suspense", label: "Mukul", tone: "Suspense" },
    { id: "suman_hi_companion", label: "Suman", tone: "Gentle dialogue" },
    { id: "sarika_hi_conversation", label: "Sarika", tone: "Conversational" },
    { id: "aayan_hi_conversational", label: "Aayan", tone: "Expressive dialogue" },
    { id: "mani_hi_conversational", label: "Mani", tone: "Flowing dialogue" },
    { id: "ritu_hi_social_lively", label: "Ritu", tone: "Animated" },
    { id: "anand_hi_documentary", label: "Anand", tone: "Warm narrator" },
    { id: "shubh_hi_stories_dramatic", label: "Shubh", tone: "Dramatic stories" },
    { id: "ashok_hi_news", label: "Ashok", tone: "Newsreader" },
    { id: "ashok_hi_character", label: "Ashok (Drama)", tone: "Expressive male" },
    { id: "sanchita_hi_edtech", label: "Sanchita", tone: "Bright female" },
    { id: "simran_hi_narration", label: "Simran", tone: "Calm narration" },
    { id: "shubh_enhi_companion", label: "Shubh (Warm)", tone: "Conversational" },
  ],
  "mr-IN": [
    { id: "rupali_mr_stories", label: "Rupali", tone: "Soft storyteller" },
    { id: "ritu_mr_narration", label: "Ritu", tone: "Narrator" },
    { id: "mrunal_mr_narration", label: "Mrunal", tone: "Warm narrator" },
    { id: "soham_mr_narration", label: "Soham", tone: "Classic male" },
    { id: "ishita_mr_conversational", label: "Ishita", tone: "Bright dialogue" },
    { id: "neha_mr_narration", label: "Neha", tone: "Calm narration" },
    { id: "nilesh_mr_conversation", label: "Nilesh", tone: "Bold character" },
    { id: "mukul_mr_stories", label: "Mukul", tone: "Storyteller" },
  ],
  hinglish: [
    { id: "shubh_hi_stories_mixed", label: "Shubh", tone: "Storyteller" },
    { id: "kunal_hi_kids", label: "Kunal", tone: "Gentle and soft" },
    { id: "chhavi_hi_kids", label: "Chhavi", tone: "Young and energetic" },
    { id: "advait_hi_character", label: "Advait", tone: "Lively character" },
    { id: "mukul_hi_suspense", label: "Mukul", tone: "Suspense" },
    { id: "ishita_enhi_companion", label: "Ishita", tone: "Friendly dialogue" },
    { id: "shalini_enhi_companion", label: "Shalini", tone: "Warm dialogue" },
    { id: "aayan_hi_conversational", label: "Aayan", tone: "Expressive dialogue" },
    { id: "roopa_hi_narration", label: "Roopa", tone: "Warm narration" },
    { id: "shubh_hi_stories_dramatic", label: "Shubh", tone: "Dramatic stories" },
    { id: "anand_hi_documentary", label: "Anand", tone: "Warm documentary" },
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

// Each column is a supported persona in English, Hindi, Marathi and Hinglish.
// A role belongs to the actor. A line's changing mood never switches the actor.
const roles: Record<VoiceRole, [string, string, string, string]> = {
  storyteller: ["aditi_en_stories", "shubh_hi_stories_mixed", "rupali_mr_stories", "roopa_hi_narration"],
  young_girl: ["nupur_en_kids", "chhavi_hi_kids", "ishita_mr_conversational", "chhavi_hi_kids"],
  young_boy: ["dev_en_conversational", "kunal_hi_kids", "nilesh_mr_conversation", "kunal_hi_kids"],
  lively_woman: ["ishita_en_stories", "ritu_hi_social_lively", "ishita_mr_conversational", "sanchita_enhi_companion"],
  gentle_woman: ["chandrika_en_stories", "roopa_hi_narration", "neha_mr_narration", "simran_enhi_companion"],
  lively_man: ["deven_en_conversation", "ashok_hi_character", "nilesh_mr_conversation", "ashok_hi_character"],
  gentle_man: ["shubh_en_audiobook", "mani_hi_conversational", "soham_mr_narration", "shubh_enhi_companion"],
  commanding_man: ["varun_en_suspense", "shubh_hi_stories_dramatic", "mukul_mr_stories", "shubh_hi_stories_dramatic"],
  mysterious_man: ["rustom_en_suspense", "mukul_hi_suspense", "mukul_mr_stories", "mukul_hi_suspense"],
};

const fallbackRole: Record<Archetype, VoiceRole> = {
  narrator_en: "storyteller", narrator_hi: "storyteller", lion_hi: "commanding_man",
  rabbit_hi: "young_boy", bright_female: "lively_woman", calm_female: "gentle_woman",
  bright_male: "lively_man", warm_male: "gentle_man",
};

// Prefer additional conversational voices over reusing the same actor in a scene.
const understudies = {
  "en-IN": { women: ["roopa_en_conversational", "sanchita_en_companion"], men: ["sarang_en_narration"] },
  "hi-IN": { women: ["sarika_hi_conversation", "suman_hi_companion"], men: ["advait_hi_character", "aayan_hi_conversational"] },
  "mr-IN": { women: ["ritu_mr_narration", "mrunal_mr_narration"], men: [] },
  hinglish: { women: ["ishita_enhi_companion", "shalini_enhi_companion"], men: ["advait_hi_character", "aayan_hi_conversational"] },
};

export function castVoices(characters: Character[], language: LanguageCode, expressive: boolean, slug?: string) {
  const column = { "en-IN": 0, "hi-IN": 1, "mr-IN": 2, hinglish: 3 }[language];
  const used = new Set<string>();
  const actor = (id: string) => id.split("_")[0];
  return Object.fromEntries(characters.map((character) => {
    if (!expressive) return [character.id, resolveVoice(character, language, slug)];
    const role = character.role ?? fallbackRole[character.archetype];
    const preferred = roles[role][column];
    const female = ["young_girl", "lively_woman", "gentle_woman"].includes(role);
    const alternatives = role === "storyteller" ? Object.values(roles)
      : female
        ? [roles.lively_woman, roles.gentle_woman, roles.young_girl]
        : [roles.lively_man, roles.gentle_man, roles.commanding_man, roles.mysterious_man, roles.young_boy];
    const extras = understudies[language][female ? "women" : "men"];
    const options = [preferred, ...alternatives.map((r) => r[column]), ...extras];
    const speaker = options.find((id) => !used.has(actor(id))) ?? preferred;
    used.add(actor(speaker));
    return [character.id, speaker];
  })) as Record<string, string>;
}
