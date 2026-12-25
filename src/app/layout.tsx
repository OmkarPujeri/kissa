import type { Metadata, Viewport } from "next";
import { Mukta, Tiro_Devanagari_Hindi } from "next/font/google";
import "./globals.css";

const tiro = Tiro_Devanagari_Hindi({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["devanagari", "latin"],
  variable: "--font-tiro-devanagari-hindi",
  display: "swap",
});

const mukta = Mukta({
  weight: ["400", "500", "600", "700"],
  subsets: ["devanagari", "latin"],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kissa — Stories you can talk back to",
  description:
    "Characters read the story aloud in their own voices. Interrupt any character with a question and test what you remember.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F7F3" },
    { media: "(prefers-color-scheme: dark)", color: "#17201D" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${tiro.variable} ${mukta.variable} h-full`}>
      <body className="min-h-full bg-paper text-ink flex flex-col">{children}</body>
    </html>
  );
}
