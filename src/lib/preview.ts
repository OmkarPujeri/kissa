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
        text: "A White Rabbit ran past Alice. Suddenly, it pulled a watch out of its waistcoat pocket.",
        audioUrl: "/samples/en-narrator.mp3",
        color: "ink",
      },
      {
        id: "en-alice",
        speaker: "alice",
        name: "Alice",
        text: "A rabbit… with a pocket watch?",
        audioUrl: "/samples/en-alice.mp3",
        color: "rabbit",
      },
      {
        id: "en-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh dear! Oh dear! I shall be late!",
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
        text: "एक सफ़ेद खरगोश एलिस के पास से दौड़ता हुआ निकला। अचानक उसने अपनी जेब से घड़ी निकाली।",
        audioUrl: "/samples/hi-narrator.mp3",
        color: "ink",
      },
      {
        id: "hi-alice",
        speaker: "alice",
        name: "Alice",
        text: "खरगोश… और उसकी जेब में घड़ी?",
        audioUrl: "/samples/hi-alice.mp3",
        color: "rabbit",
      },
      {
        id: "hi-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "अरे बाप रे! मुझे तो देर हो जाएगी!",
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
        text: "एक पांढरा ससा अॅलिसच्या जवळून धावत गेला. अचानक त्याने खिशातून घड्याळ काढलं.",
        audioUrl: "/samples/mr-narrator.mp3",
        color: "ink",
      },
      {
        id: "mr-alice",
        speaker: "alice",
        name: "Alice",
        text: "ससा… आणि त्याच्या खिशात घड्याळ?",
        audioUrl: "/samples/mr-alice.mp3",
        color: "rabbit",
      },
      {
        id: "mr-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "अरे देवा! आता मला उशीर होणार!",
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
        text: "एक White Rabbit ऐलिस के पास से भागा। अचानक उसने अपनी pocket से घड़ी निकाली।",
        audioUrl: "/samples/hg-narrator.mp3",
        color: "ink",
      },
      {
        id: "hg-alice",
        speaker: "alice",
        name: "Alice",
        text: "एक खरगोश… और उसके पास pocket watch?",
        audioUrl: "/samples/hg-alice.mp3",
        color: "rabbit",
      },
      {
        id: "hg-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh dear! मुझे तो बहुत late हो जाएगा!",
        audioUrl: "/samples/hg-rabbit.mp3",
        color: "plum",
      },
    ],
  },
};
