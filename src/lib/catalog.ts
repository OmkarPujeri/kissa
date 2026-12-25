import { createHash } from "node:crypto";

export type BookCategory =
  | "Kids"
  | "Marathi"
  | "Hinglish"
  | "Hindi Stories"
  | "Novels"
  | "Essays";

export type CoverKey =
  | "rabbit-hole"
  | "lion"
  | "jungle"
  | "lamp"
  | "chawl"
  | "crescent"
  | "well"
  | "letter"
  | "brinjal"
  | "sherlock"
  | "hound"
  | "manor"
  | "quill"
  | "lantern";

export interface CatalogEntry {
  slug: string;
  id: string;
  title: string;
  author: string;
  category: BookCategory;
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
    cover: "rabbit-hole",
    coverImage: "/covers/alice-wonderland.jpg",
    blurb: "Alice follows a waistcoat-wearing White Rabbit down a very strange hole and meets a cast that never stops talking.",
    durationMin: 3,
    featuredSpeaker: "White Rabbit",
    featuredLine: "Oh my ears and whiskers, how late it is getting!",
  },
  {
    slug: "lion-and-rabbit",
    title: "The Panchatantra: The Lion and the Rabbit",
    author: "Vishnu Sharma",
    category: "Kids",
    cover: "lion",
    coverImage: "/covers/lion-and-rabbit.jpg",
    blurb: "A clever little rabbit outwits a boastful jungle lion with one deep well and a fearless plan.",
    durationMin: 3,
    featuredSpeaker: "Rabbit",
    featuredLine: "Maharaj, another lion stopped me on the path and claimed this forest is his.",
  },
  {
    slug: "jungle-book",
    title: "The Jungle Book: Mowgli's Brothers",
    author: "Rudyard Kipling",
    category: "Kids",
    cover: "jungle",
    coverImage: "/covers/jungle-book.jpg",
    blurb: "A man-cub is raised by the Seeonee wolf pack while Shere Khan waits at the edge of Council Rock.",
    durationMin: 3,
    featuredSpeaker: "Bagheera",
    featuredLine: "The Law of the Jungle lays down clearly that any wolf may buy a cub's life.",
  },
  {
    slug: "shyamchi-aai",
    title: "Shyamchi Aai",
    author: "Sane Guruji",
    category: "Marathi",
    cover: "lamp",
    coverImage: "/covers/shyamchi-aai.jpg",
    blurb: "A warm Marathi chapter of childhood, quiet courage, and a mother's enduring wisdom.",
    durationMin: 3,
    featuredSpeaker: "Aai",
    featuredLine: "श्याम, पायाला घाण लागू नये म्हणून जसा जपतोस, तसंच मनालाही जपावं.",
  },
  {
    slug: "batatyachi-chawl",
    title: "Batatyachi Chawl",
    author: "P. L. Deshpande",
    category: "Marathi",
    cover: "chawl",
    coverImage: "/covers/batatyachi-chawl.jpg",
    blurb: "Life in a classic Mumbai chawl, performed with warmth, sharp timing, and unmistakable Marathi humour.",
    durationMin: 3,
    featuredSpeaker: "Narrator",
    featuredLine: "बटाट्याच्या चाळीत कोणाच्याही घरात काय शिजतंय हे वासावरूनच कळतं.",
  },
  {
    slug: "idgah",
    title: "Idgah",
    author: "Munshi Premchand",
    category: "Hindi Stories",
    cover: "crescent",
    coverImage: "/covers/idgah.jpg",
    blurb: "Little Hamid skips the sweets and rides at the Eid fair to buy a pair of iron tongs for his grandmother.",
    durationMin: 3,
    featuredSpeaker: "Hamid",
    featuredLine: "तुम्हारी उँगलियाँ तवे से जल जाती थीं, इसलिए मैंने इसे लिया।",
  },
  {
    slug: "panch-parmeshwar",
    title: "Panch Parmeshwar",
    author: "Munshi Premchand",
    category: "Hindi Stories",
    cover: "well",
    coverImage: "/covers/panch-parmeshwar.jpg",
    blurb: "Two lifelong friends learn what justice truly demands when one is seated as the village sarpanch.",
    durationMin: 3,
    featuredSpeaker: "Algu",
    featuredLine: "पंच के मुँह से परमेश्वर बोलता है। दोस्ती अपनी जगह और न्याय अपनी जगह।",
  },
  {
    slug: "usne-kaha-tha",
    title: "Usne Kaha Tha",
    author: "Chandradhar Sharma Guleri",
    category: "Hindi Stories",
    cover: "letter",
    coverImage: "/covers/usne-kaha-tha.jpg",
    blurb: "A fleeting childhood memory in Amritsar becomes a vow kept across a cold frontier trench.",
    durationMin: 3,
    featuredSpeaker: "Lehna Singh",
    featuredLine: "तेरी कुड़माई हो गई? यही एक सवाल बरसों बाद भी याद रह गया।",
  },
  {
    slug: "tenali-rama",
    title: "Tenali Rama & the Brinjal Curry",
    author: "Folk Retelling",
    category: "Hinglish",
    cover: "brinjal",
    coverImage: "/covers/tenali-rama.jpg",
    blurb: "The sharp-witted Vijayanagara court jester turns one humble brinjal into a hilarious royal lesson.",
    durationMin: 3,
    featuredSpeaker: "Tenali Rama",
    featuredLine: "Maharaj, taste toh royal garden ka hai, par asli magic timing mein hota hai!",
  },
  {
    slug: "sherlock-bohemia",
    title: "Sherlock Holmes: A Scandal in Bohemia",
    author: "Arthur Conan Doyle",
    category: "Hinglish",
    cover: "sherlock",
    coverImage: "/covers/sherlock-bohemia.jpg",
    blurb: "A king hires Sherlock Holmes to recover a photograph from Irene Adler, who outwits them both.",
    durationMin: 3,
    featuredSpeaker: "Sherlock Holmes",
    featuredLine: "You see, Watson, par tum observe nahi karte, farq bas itna sa hai.",
  },
  {
    slug: "hound-baskervilles",
    title: "The Hound of the Baskervilles",
    author: "Arthur Conan Doyle",
    category: "Novels",
    cover: "hound",
    coverImage: "/covers/hound-baskervilles.jpg",
    blurb: "An ancient family curse, a fog-bound Dartmoor heath, and a spectral hound heard across the dark.",
    durationMin: 3,
    featuredSpeaker: "Dr. Mortimer",
    featuredLine: "Mr. Holmes, they were the footprints of a gigantic hound.",
  },
  {
    slug: "pride-and-prejudice",
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Novels",
    cover: "manor",
    coverImage: "/covers/pride-and-prejudice.jpg",
    blurb: "Chapter I: Mrs Bennet has urgent news about Netherfield Park, and the entire household stirs to life.",
    durationMin: 3,
    featuredSpeaker: "Mrs. Bennet",
    featuredLine: "My dear Mr. Bennet, have you heard that Netherfield Park is let at last?",
  },
  {
    slug: "on-reading",
    title: "On Reading",
    author: "Rabindranath Tagore",
    category: "Essays",
    cover: "quill",
    coverImage: "/covers/on-reading.jpg",
    blurb: "A luminous meditation on why books matter and how a true reader makes every page their own.",
    durationMin: 3,
    featuredSpeaker: "Narrator",
    featuredLine: "A book is not a finished monument; it wakes only when a reader listens closely.",
  },
  {
    slug: "self-reliance",
    title: "Self-Reliance",
    author: "Ralph Waldo Emerson",
    category: "Essays",
    cover: "lantern",
    coverImage: "/covers/self-reliance.jpg",
    blurb: "Trust your own voice, says Emerson, and the whole world rearranges itself around conviction.",
    durationMin: 3,
    featuredSpeaker: "Narrator",
    featuredLine: "Trust thyself: every heart vibrates to that iron string.",
  },
];

export const CATALOG: CatalogEntry[] = RAW.map((entry) => ({
  ...entry,
  id: slugToUuid(entry.slug),
}));

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return CATALOG.find((entry) => entry.id === id);
}
