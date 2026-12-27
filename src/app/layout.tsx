import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Mono,
  Inter,
  JetBrains_Mono,
  Newsreader,
  Tiro_Devanagari_Hindi,
} from "next/font/google";
import "./globals.css";
import "./reader.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const tiro = Tiro_Devanagari_Hindi({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["devanagari", "latin"],
  variable: "--font-tiro-devanagari-hindi",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kissa-sarvam.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kissa · Audiobooks you can talk to",
    template: "%s · Kissa",
  },
  description:
    "Full-cast interactive audiobooks in English, Hindi, Hinglish, and Marathi. Listen with distinct character voices, pause to ask without spoilers, and remember what you read.",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Kissa",
    title: "Kissa — Full-cast audiobooks you can talk to",
    description:
      "Turn any PDF, book page, or chapter into a multi-voice audiobook in English, Hindi, Hinglish, and Marathi — with spoiler-free voice Q&A and Memory Cards.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kissa — Full-cast audiobooks you can talk to",
    description:
      "Turn any PDF, book page, or chapter into a multi-voice audiobook in 4 languages — with spoiler-free voice Q&A and Memory Cards.",
  },
  icons: {
    icon: [
      { url: "/kissa-mark.png?v=4", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico?v=4", sizes: "any" },
    ],
    shortcut: "/kissa-mark.png?v=4",
    apple: "/kissa-mark.png?v=4",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#FAF9F6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${ibmPlexMono.variable} ${inter.variable} ${jetbrainsMono.variable} ${tiro.variable} h-full`}
    >
      <body className="relative flex min-h-full flex-col bg-paper text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-ink"
        >
          Skip to content
        </a>
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
