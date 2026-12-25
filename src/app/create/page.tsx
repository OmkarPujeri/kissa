import type { Metadata } from "next";
import { CreateChapterClient } from "@/components/CreateChapterClient";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Create chapter | Kissa",
  description:
    "Paste a book chapter or short story. Kissa casts each voice, enables spoiler-safe questions, and creates recall checks.",
};

export default function CreatePage() {
  return (
    <div className="min-h-screen flex flex-col text-ink">
      <SiteHeader active="create" />

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10"
      >
        <div className="max-w-3xl space-y-3">
          <h1 className="font-story text-[40px] sm:text-[50px] leading-[1.08] tracking-[-0.02em] text-balance">
            Turn any chapter into a voiced story.
          </h1>
          <p className="text-[17px] leading-[1.6] text-muted">
            Paste up to 4,000 characters. Kissa casts each voice, enables spoiler-safe questions, and creates recall checks.
          </p>
        </div>

        <CreateChapterClient />
      </main>

      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted">
          <div className="inline-flex items-center gap-2">
            <KissaMark size={20} />
            <span className="font-medium text-ink">Kissa</span>
          </div>
          <p>
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, and Saaras v4.
          </p>
        </div>
      </footer>
    </div>
  );
}
