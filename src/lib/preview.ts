import type { LanguageCode } from "./schema";

export interface PreviewLine {
  id: string;
  speaker: string;
  name: string;
  text: string;
  audioUrl: string;
  color: "ink" | "lion" | "rabbit" | "plum";
}

export interface LanguagePreview {
  book: string;
  author: string;
  lines: PreviewLine[];
}

export const PREVIEW_BY_LANGUAGE: Record<LanguageCode, LanguagePreview> = {
  "en-IN": {
    book: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    lines: [
      {
        id: "en-narrator",
        speaker: "narrator",
        name: "Narrator",
        text: "Alice was beginning to get very tired of sitting by her sister on the bank, when a White Rabbit ran close by her.",
        audioUrl: "/samples/en-narrator.mp3",
        color: "ink",
      },
      {
        id: "en-alice",
        speaker: "alice",
        name: "Alice",
        text: "Oh dear! Oh dear! I shall be too late!",
        audioUrl: "/samples/en-alice.mp3",
        color: "rabbit",
      },
      {
        id: "en-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh my ears and whiskers, how late it is getting!",
        audioUrl: "/samples/en-rabbit.mp3",
        color: "plum",
      },
    ],
  },
  "hi-IN": {
    book: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    lines: [
      {
        id: "hi-narrator",
        speaker: "narrator",
        name: "Narrator",
        text: "एलिस अपनी बहन के पास बैठकर बहुत ऊब चुकी थी, तभी एक सफ़ेद खरगोश उसके पास से भागा।",
        audioUrl: "/samples/hi-narrator.mp3",
        color: "ink",
      },
      {
        id: "hi-alice",
        speaker: "alice",
        name: "Alice",
        text: "अरे नहीं! अरे नहीं! मुझे बहुत देर हो जाएगी!",
        audioUrl: "/samples/hi-alice.mp3",
        color: "rabbit",
      },
      {
        id: "hi-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "मेरे कान और मूँछें! कितनी देर हो रही है!",
        audioUrl: "/samples/hi-rabbit.mp3",
        color: "plum",
      },
    ],
  },
  "mr-IN": {
    book: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    lines: [
      {
        id: "mr-narrator",
        speaker: "narrator",
        name: "Narrator",
        text: "अॅलिस आपल्या बहिणीजवळ बसून कंटाळली होती, तेवढ्यात एक पांढरा ससा तिच्याजवळून पळाला.",
        audioUrl: "/samples/mr-narrator.mp3",
        color: "ink",
      },
      {
        id: "mr-alice",
        speaker: "alice",
        name: "Alice",
        text: "अरेरे! अरेरे! मला खूप उशीर होईल!",
        audioUrl: "/samples/mr-alice.mp3",
        color: "rabbit",
      },
      {
        id: "mr-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "माझे कान आणि मिशा! किती उशीर होत आहे!",
        audioUrl: "/samples/mr-rabbit.mp3",
        color: "plum",
      },
    ],
  },
  hinglish: {
    book: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    lines: [
      {
        id: "hg-narrator",
        speaker: "narrator",
        name: "Narrator",
        text: "Alice अपनी sister के पास बैठकर बोर हो रही थी, तभी एक White Rabbit उसके पास से भागा।",
        audioUrl: "/samples/hg-narrator.mp3",
        color: "ink",
      },
      {
        id: "hg-alice",
        speaker: "alice",
        name: "Alice",
        text: "Oh dear! मुझे बहुत late हो जाएगा!",
        audioUrl: "/samples/hg-alice.mp3",
        color: "rabbit",
      },
      {
        id: "hg-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh my ears and whiskers, कितनी late हो गई!",
        audioUrl: "/samples/hg-rabbit.mp3",
        color: "plum",
      },
    ],
  },
};
