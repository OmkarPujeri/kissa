import type { LanguageCode, SarvamLanguageCode } from "./schema";

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  tag: string;
  sarvamCode: SarvamLanguageCode;
  blurb: string;
  nativeLabel: string;
}

// Sarvam Bulbul v4 Flash accepts en-IN, hi-IN, and mr-IN.
// Hinglish is code-mixed Hindi + English, sent to Sarvam as hi-IN (verified in docs.sarvam.ai).
export const LANGUAGES: LanguageOption[] = [
  {
    code: "en-IN",
    label: "English",
    tag: "EN",
    sarvamCode: "en-IN",
    blurb: "Indian English narration with a full cast.",
    nativeLabel: "English",
  },
  {
    code: "hi-IN",
    label: "Hindi",
    tag: "HI",
    sarvamCode: "hi-IN",
    blurb: "Natural Hindi, written in Devanagari.",
    nativeLabel: "हिंदी",
  },
  {
    code: "mr-IN",
    label: "Marathi",
    tag: "MR",
    sarvamCode: "mr-IN",
    blurb: "Natural Marathi with distinct character voices.",
    nativeLabel: "मराठी",
  },
  {
    code: "hinglish",
    label: "Hinglish",
    tag: "HINGLISH",
    sarvamCode: "hi-IN",
    blurb: "Conversational Hindi and English, code-mixed.",
    nativeLabel: "Hinglish",
  },
];

export function toSarvamLanguageCode(code: LanguageCode): SarvamLanguageCode {
  return code === "hinglish" ? "hi-IN" : code;
}

export function languageLabel(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.label ?? "English";
}

export function languageTag(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.tag ?? "EN";
}

export function languageScriptInstruction(code: LanguageCode): string {
  switch (code) {
    case "hi-IN":
      return "Reply in natural Hindi. Write ALL Hindi words in Devanagari script (never romanized Hindi). Everyday English words may stay in English.";
    case "mr-IN":
      return "Reply in natural Marathi. Write ALL Marathi words in Devanagari script. Common English words may stay in English.";
    case "hinglish":
      return "Reply in natural conversational Hinglish. Write Hindi words in Devanagari script and keep English words in Latin script.";
    default:
      return "Reply in natural, clear English.";
  }
}
