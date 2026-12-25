import type { Metadata } from "next";
import { CardsShelfClient } from "@/components/CardsShelfClient";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Memory Cards | Kissa",
  description: "Key details you remembered and points worth revisiting from past chapters.",
};

export default function CardsPage() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <SiteHeader active="cards" />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8 sm:py-10"
      >
        <header className="space-y-2">
          <h1 className="hero-enter font-story text-[38px] leading-[1.04] tracking-[-0.02em] text-ink text-balance sm:text-[48px]">
            Memory Cards
          </h1>
          <p className="hero-enter-delay-1 max-w-[54ch] text-[15.5px] leading-[1.6] text-muted text-pretty">
            Archival notes of what you remembered from each chapter, paired with your 2027 reading goal.
          </p>
        </header>

        <CardsShelfClient />
      </main>

      <footer className="border-t border-border bg-paper/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <KissaMark size={24} />
            <span className="font-story text-[22px] leading-none text-ink">kissa</span>
          </div>
          <p className="text-xs">Saved locally in your browser for quick chapter review.</p>
        </div>
      </footer>
    </div>
  );
}
