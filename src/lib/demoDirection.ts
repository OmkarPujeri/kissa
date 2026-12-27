import type { Delivery, VoiceRole } from "./performance";
import type { Character } from "./schema";

// Editorial choices are keyed to the original line numbers, shared by every translation.
export const scores: Record<string, { roles: Record<string, VoiceRole>; lines: Delivery[] }> = {
  "alice-wonderland": {
    roles: { narrator: "storyteller", alice: "young_girl", rabbit: "lively_man" },
    lines: ["natural", "curious", "playful", "urgent", "excited", "urgent", "tense", "curious", "playful", "urgent"],
  },
  idgah: {
    roles: { narrator: "storyteller", hamid: "young_boy", amina: "gentle_woman", mohsin: "lively_man" },
    lines: ["natural", "tense", "tender", "natural", "playful", "tender", "excited", "tense", "angry", "tender", "sad"],
  },
  "pride-and-prejudice": {
    roles: { narrator: "storyteller", "mrs-bennet": "lively_woman", "mr-bennet": "gentle_man" },
    lines: ["dry", "natural", "excited", "dry", "excited", "curious", "excited", "dry", "angry", "dry", "urgent", "playful", "tense"],
  },
  "lion-and-rabbit": {
    roles: { narrator: "gentle_woman", lion: "commanding_man", rabbit: "lively_man" },
    lines: ["natural", "angry", "natural", "playful", "tense", "natural", "playful", "tense", "angry",
      "urgent", "angry", "tense", "natural", "tense", "angry", "urgent", "playful", "tender"],
  },
  "hound-baskervilles": {
    roles: { narrator: "storyteller", watson: "gentle_man", mortimer: "mysterious_man", sherlock: "commanding_man" },
    lines: ["tense", "sad", "curious", "tense", "urgent", "tense", "excited", "natural", "curious", "urgent", "dry"],
  },
  "jungle-book": {
    roles: { narrator: "storyteller", father: "gentle_man", mother: "gentle_woman", shere: "commanding_man" },
    lines: ["natural", "urgent", "tense", "excited", "curious", "tender", "tense", "angry", "angry", "tense"],
  },
  mystery: {
    roles: { narrator: "mysterious_man", tara: "lively_woman", devi: "gentle_woman" },
    lines: ["tense", "urgent", "natural", "dry", "excited", "tense", "urgent", "natural", "curious",
      "angry", "tense", "dry", "curious", "tender", "natural", "tense", "excited", "playful"],
  },
  "panch-parmeshwar": {
    roles: { narrator: "storyteller", jumman: "lively_man", alagu: "gentle_man", khala: "gentle_woman" },
    lines: ["natural", "sad", "tense", "tender", "dry", "natural", "natural", "angry", "tense", "natural", "tender", "tender"],
  },
  "self-reliance": {
    roles: { narrator: "storyteller", emerson: "gentle_man" },
    lines: ["natural", "natural", "dry", "excited", "natural", "tense", "natural", "tender", "dry"],
  },
  "sherlock-bohemia": {
    roles: { narrator: "storyteller", sherlock: "mysterious_man", watson: "gentle_man", irene: "lively_woman" },
    lines: ["tense", "curious", "natural", "excited", "dry", "tense", "playful", "natural", "excited", "dry"],
  },
  "shyamchi-aai": {
    roles: { narrator: "storyteller", shyam: "young_boy", aai: "gentle_woman" },
    lines: ["natural", "urgent", "playful", "tense", "playful", "tender", "curious", "tender", "tender"],
  },
  "tenali-rama": {
    roles: { narrator: "storyteller", tenali: "lively_man", raja: "commanding_man" },
    lines: ["natural", "excited", "curious", "playful", "tense", "dry", "natural", "excited", "playful", "natural", "tender"],
  },
  "usne-kaha-tha": {
    roles: { narrator: "storyteller", lehna: "gentle_man", subedarni: "gentle_woman", wazira: "lively_man" },
    lines: ["natural", "playful", "playful", "natural", "excited", "tense", "natural", "tender", "tense", "urgent", "tender", "sad"],
  },
};

export function directedCharacters(characters: Character[], slug?: string): Character[] {
  const score = slug && scores[slug];
  if (!score) return characters;
  return characters.map((c) => ({ ...c, role: score.roles[c.id] ?? c.role }));
}
