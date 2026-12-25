import type { Metadata } from "next";
import { CreateChapterClient } from "@/components/CreateChapterClient";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Create Audiobook | Kissa",
  description:
    "Upload a PDF or paste a chapter. Kissa casts every character in English, Hindi, Marathi, or Hinglish.",
};

export default function CreatePage() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <SiteHeader active="create" />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-7 px-4 py-8 sm:px-8 sm:py-10"
      >
        <div className="max-w-3xl space-y-2">
          <h1 className="hero-enter font-story text-[38px] leading-[1.03] tracking-[-0.02em] text-ink sm:text-[48px]">
            Turn any chapter into a full-cast audiobook.
          </h1>
          <p className="hero-enter-delay-1 max-w-[58ch] text-[15.5px] leading-[1.6] text-muted">
            Upload a PDF, snap a page, or paste text, then choose English, Hindi, Hinglish, or
            Marathi. Kissa casts every character with a distinct Sarvam voice so you can listen and
            talk back without spoilers.
          </p>
        </div>

        <CreateChapterClient />
      </main>

      <footer className="border-t border-border bg-paper/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <KissaMark size={24} />
            <span className="font-story text-[22px] leading-none text-ink">kissa</span>
          </div>
          <p className="text-xs">
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, Saaras v4, and Document AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
