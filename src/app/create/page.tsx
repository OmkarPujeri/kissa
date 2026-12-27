import type { Metadata } from "next";
import { CreateChapterClient } from "@/components/CreateChapterClient";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Create an audiobook",
  description:
    "Upload a PDF, snap a book page, or paste a chapter. Kissa casts every character in English, Hindi, Marathi, or Hinglish.",
};

export default function CreatePage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader active="create" />

      <main id="main-content" className="site-width flex-1 space-y-8 py-10 sm:py-14 !max-w-[790px]">
        <header className="space-y-2">
          <h1 className="font-story text-[38px] leading-[1.08] tracking-tight sm:text-[50px]">
            Create an audiobook
          </h1>
          <p className="max-w-[65ch] leading-relaxed text-muted">
            Add a chapter and choose the language you want to hear.
          </p>
        </header>
        <CreateChapterClient />
      </main>

      <SiteFooter />
    </div>
  );
}
