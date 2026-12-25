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
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/f7a8009632412063697b23254a29849a168c0707faa7a8740d70649236f53258.mp3",
        color: "ink",
      },
      {
        id: "en-alice",
        speaker: "alice",
        name: "Alice",
        text: "Oh dear! Oh dear! I shall be too late!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/ae3044b55e172fae4c466b6f6fe20e077ba4890c856a54223cb707859cd77d45.mp3",
        color: "rabbit",
      },
      {
        id: "en-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh my ears and whiskers, how late it is getting!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/2cd5fcb4bfa3978869bde7fa099cc89f20c12d3f1bc4662ba7fd53a1268bb93f.mp3",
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
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/96634b2feaaafb93b76e094652ab1220efaeb21158bf108351e16b3e1260abaf.mp3",
        color: "ink",
      },
      {
        id: "hi-alice",
        speaker: "alice",
        name: "Alice",
        text: "अरे नहीं! अरे नहीं! मुझे बहुत देर हो जाएगी!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/b428facb143c2d5784f89e41a04f8b998f585ed4d5712ee92648d3fd0465d680.mp3",
        color: "rabbit",
      },
      {
        id: "hi-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "मेरे कान और मूँछें! कितनी देर हो रही है!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/761e45031b6eea0f402a9d1baf6474ad892610138bf781d938ba9e29ad09c068.mp3",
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
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/02efd03e10dbe241f319c9633946fd87f2ab8cff0b9436f1024ee1538542105d.mp3",
        color: "ink",
      },
      {
        id: "mr-alice",
        speaker: "alice",
        name: "Alice",
        text: "अरेरे! अरेरे! मला खूप उशीर होईल!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/c985decfc60bb22cfcc3392a61272f412ea25be3f1d48ad341d6ea032ff3e258.mp3",
        color: "rabbit",
      },
      {
        id: "mr-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "माझे कान आणि मिशा! किती उशीर होत आहे!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/18e2a2a402a9fd8197e775ff6de6fab84332b2a08f97ded338df4bcc71909795.mp3",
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
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/d44f2bf523530610a0eca9a98fe1eb84548924accdbdc1b74d617c54d12d085a.mp3",
        color: "ink",
      },
      {
        id: "hg-alice",
        speaker: "alice",
        name: "Alice",
        text: "Oh dear! मुझे बहुत late हो जाएगा!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/0426066943815a02cca249297f1a8a3da78993a21f0ea1190f1001f31bf7ead4.mp3",
        color: "rabbit",
      },
      {
        id: "hg-rabbit",
        speaker: "rabbit",
        name: "White Rabbit",
        text: "Oh my ears and whiskers, कितनी late हो गई!",
        audioUrl: "https://epiarvfjixuilmztcnae.supabase.co/storage/v1/object/public/audio/2f077aff28fc9c0e91794439b48412422fb0118afac7a230ec8b5a294320f261.mp3",
        color: "plum",
      },
    ],
  },
};
