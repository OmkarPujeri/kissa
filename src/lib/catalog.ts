import { createHash } from "node:crypto";

export type BookCategory =
  | "Kids"
  | "Marathi"
  | "Hinglish"
  | "Hindi Stories"
  | "Novels"
  | "Essays";

export type EditionKind = "excerpt" | "adaptation" | "original";

export type CoverKey =
  | "rabbit-hole"
  | "lion"
  | "jungle"
  | "lamp"
  | "crescent"
  | "well"
  | "letter"
  | "brinjal"
  | "sherlock"
  | "hound"
  | "manor"
  | "lantern"
  | "copper-dish";

export interface CatalogEntry {
  slug: string;
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  edition: EditionKind;
  editionLabel: string;
  cover: CoverKey;
  coverImage: string;
  blurb: string;
  durationMin: number;
  featuredLine: string;
  featuredSpeaker: string;
}

export const CATEGORY_ORDER: BookCategory[] = [
  "Kids",
  "Hindi Stories",
  "Marathi",
  "Hinglish",
  "Novels",
  "Essays",
];

export const LIBRARY_FILTERS = ["All", ...CATEGORY_ORDER] as const;
export type LibraryFilter = (typeof LIBRARY_FILTERS)[number];

export function slugToUuid(slug: string): string {
  const hex = createHash("sha256").update(`kissa-demo:${slug}`).digest("hex").slice(0, 32);
  const part3 = `4${hex.slice(13, 16)}`;
  const variantNibble = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const part4 = `${variantNibble}${hex.slice(17, 20)}`;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${part3}-${part4}-${hex.slice(20, 32)}`;
}

const RAW: Array<Omit<CatalogEntry, "id">> = [
  {
    slug: "alice-wonderland",
    title: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    category: "Kids",
    edition: "excerpt",
    editionLabel: "Public-domain excerpt",
    cover: "rabbit-hole",
    coverImage: "/covers/alice-wonderland.svg",
    blurb: "Chapter I excerpt: Alice follows the waistcoat-wearing White Rabbit down the rabbit-hole.",
    durationMin: 3,
    featuredSpeaker: "White Rabbit",
    featuredLine: "Oh my ears and whiskers, how late it's getting!",
  },
  {
    slug: "lion-and-rabbit",
    title: "The Panchatantra: The Lion and the Rabbit",
    author: "Vishnu Sharma (Hindi Adaptation)",
    category: "Kids",
    edition: "adaptation",
    editionLabel: "Hinglish adaptation",
    cover: "lion",
    coverImage: "/covers/lion-and-rabbit.svg",
    blurb: "A lively Hindi-Hinglish adaptation of the classic Panchatantra fable where a rabbit outwits a lion.",
    durationMin: 3,
    featuredSpeaker: "Bunty",
    featuredLine: "ताक़त में मैं छोटा हूँ, पर दिमाग़ में नहीं!",
  },
  {
    slug: "jungle-book",
    title: "The Jungle Book: Mowgli's Brothers",
    author: "Rudyard Kipling",
    category: "Kids",
    edition: "excerpt",
    editionLabel: "Public-domain excerpt",
    cover: "jungle",
    coverImage: "/covers/jungle-book.svg",
    blurb: "Opening excerpt: Father Wolf and Mother Wolf shelter the naked man-cub from Shere Khan.",
    durationMin: 3,
    featuredSpeaker: "Mother Wolf",
    featuredLine: "The man's cub is mine, Lungri, mine to me! He shall live to run with the Pack!",
  },
  {
    slug: "shyamchi-aai",
    title: "Shyamchi Aai",
    author: "Sane Guruji (Adapted Excerpt)",
    category: "Marathi",
    edition: "adaptation",
    editionLabel: "Adapted Marathi excerpt",
    cover: "lamp",
    coverImage: "/covers/shyamchi-aai.svg",
    blurb: "The beloved wet-feet episode adapted for audio: a mother teaches Shyam to keep his mind as clean as his feet.",
    durationMin: 3,
    featuredSpeaker: "आई",
    featuredLine: "श्याम, पायाला घाण लागू नये म्हणून तू जसा जपतोस, तसंच मनालाही जपावं बरं का!",
  },
  {
    slug: "idgah",
    title: "Idgah",
    author: "Munshi Premchand (Adapted Excerpt)",
    category: "Hindi Stories",
    edition: "adaptation",
    editionLabel: "Adapted Hindi excerpt",
    cover: "crescent",
    coverImage: "/covers/idgah.svg",
    blurb: "Faithful audio adaptation: little Hamid skips toys and sweets at the Eid fair to buy iron tongs for Dadi Amina.",
    durationMin: 3,
    featuredSpeaker: "हामिद",
    featuredLine: "तुम्हारी उँगलियाँ तवे से जल जाती थीं, इसलिए मैंने इसे लिया।",
  },
  {
    slug: "panch-parmeshwar",
    title: "Panch Parmeshwar",
    author: "Munshi Premchand (Adapted Excerpt)",
    category: "Hindi Stories",
    edition: "adaptation",
    editionLabel: "Adapted Hindi excerpt",
    cover: "well",
    coverImage: "/covers/panch-parmeshwar.svg",
    blurb: "Faithful audio adaptation: Jumman Shaikh and Algu Chowdhary discover what justice demands on the panchayat seat.",
    durationMin: 3,
    featuredSpeaker: "जुम्मन शेख",
    featuredLine: "पंच के पद पर बैठकर कोई किसी का दोस्त या दुश्मन नहीं होता। पंच के मुँह से परमेश्वर बोलता है।",
  },
  {
    slug: "usne-kaha-tha",
    title: "Usne Kaha Tha",
    author: "Chandradhar Sharma Guleri (Adapted Excerpt)",
    category: "Hindi Stories",
    edition: "adaptation",
    editionLabel: "Adapted Hindi excerpt",
    cover: "letter",
    coverImage: "/covers/usne-kaha-tha.svg",
    blurb: "Faithful audio adaptation: Lehna Singh remembers Amritsar's market and keeps the Subedarni's vow in the trenches of France.",
    durationMin: 3,
    featuredSpeaker: "लहना सिंह",
    featuredLine: "तेरे घर कहाँ हैं? और तेरी कुड़माई हो गई?",
  },
  {
    slug: "tenali-rama",
    title: "Tenali Rama & the Brinjal Curry",
    author: "Folk Retelling (Hinglish Adaptation)",
    category: "Hinglish",
    edition: "adaptation",
    editionLabel: "Folk adaptation",
    cover: "brinjal",
    coverImage: "/covers/tenali-rama.svg",
    blurb: "A playful Hinglish adaptation where the Vijayanagara court jester turns a humble brinjal into a royal lesson.",
    durationMin: 3,
    featuredSpeaker: "Tenali Raman",
    featuredLine: "Maharaj, असली secret यह है कि हर छोटी चीज़ को इज़्ज़त से पकाओ!",
  },
  {
    slug: "sherlock-bohemia",
    title: "Sherlock Holmes: A Scandal in Bohemia",
    author: "Arthur Conan Doyle (Hinglish Adaptation)",
    category: "Hinglish",
    edition: "adaptation",
    editionLabel: "Hinglish adaptation",
    cover: "sherlock",
    coverImage: "/covers/sherlock-bohemia.svg",
    blurb: "A Hinglish retelling of how Irene Adler outwitted Sherlock Holmes over the King of Bohemia's photograph.",
    durationMin: 3,
    featuredSpeaker: "Sherlock Holmes",
    featuredLine: "वह मुझसे भी ज़्यादा तेज़ निकलीं, एक young man के disguise में उन्होंने मुझे Good-night कहा था!",
  },
  {
    slug: "hound-baskervilles",
    title: "The Hound of the Baskervilles",
    author: "Arthur Conan Doyle (Adapted Excerpt)",
    category: "Novels",
    edition: "adaptation",
    editionLabel: "Adapted excerpt",
    cover: "hound",
    coverImage: "/covers/hound-baskervilles.svg",
    blurb: "Adapted Baker Street scene: Dr. Mortimer tells Holmes about the footprints of a gigantic hound in Yew Alley.",
    durationMin: 3,
    featuredSpeaker: "Dr. Mortimer",
    featuredLine: "Mr. Holmes, they were the footprints of a gigantic hound!",
  },
  {
    slug: "pride-and-prejudice",
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Novels",
    edition: "excerpt",
    editionLabel: "Public-domain excerpt",
    cover: "manor",
    coverImage: "/covers/pride-and-prejudice.svg",
    blurb: "Chapter I excerpt: Mrs. Bennet shares urgent news about Mr. Bingley letting Netherfield Park.",
    durationMin: 3,
    featuredSpeaker: "Mrs. Bennet",
    featuredLine: "My dear Mr. Bennet, have you heard that Netherfield Park is let at last?",
  },
  {
    slug: "self-reliance",
    title: "Self-Reliance",
    author: "Ralph Waldo Emerson",
    category: "Essays",
    edition: "excerpt",
    editionLabel: "Public-domain excerpt",
    cover: "lantern",
    coverImage: "/covers/self-reliance.svg",
    blurb: "Public-domain essay excerpt: Emerson's call to trust your own conviction over conformity.",
    durationMin: 3,
    featuredSpeaker: "Emerson",
    featuredLine: "Trust thyself: every heart vibrates to that iron string.",
  },
  {
    slug: "mystery",
    title: "The Case of the Cold Copper Dish",
    author: "Kissa Original",
    category: "Novels",
    edition: "original",
    editionLabel: "Kissa Original",
    cover: "copper-dish",
    coverImage: "/covers/mystery.svg",
    blurb: "An original Coonoor bakery mystery written specifically to test spoiler-free character Q&A and active recall.",
    durationMin: 3,
    featuredSpeaker: "Devi",
    featuredLine: "Before you arrest me over a tart, tell me why your wall clock reads eight-forty.",
  },
];

export const CATALOG: CatalogEntry[] = RAW.map((entry) => ({
  ...entry,
  id: slugToUuid(entry.slug),
}));

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return CATALOG.find((entry) => entry.id === id);
}
