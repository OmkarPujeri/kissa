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
    <div className="min-h-screen flex flex-col text-ink">
      <SiteHeader active="cards" />

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-10"
      >
        <header className="space-y-3">
          <h1 className="font-story text-[40px] sm:text-[48px] leading-[1.08] tracking-[-0.02em] text-ink">
            Memory Cards
          </h1>
          <p className="text-[17px] leading-[1.6] text-muted max-w-[56ch]">
            Key details you remembered and points worth revisiting from past chapters.
          </p>
        </header>

        <CardsShelfClient />
      </main>

      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted">
          <div className="inline-flex items-center gap-2">
            <KissaMark size={20} />
            <span className="font-medium text-ink">Kissa</span>
          </div>
          <p>Saved locally in your browser for quick chapter review.</p>
        </div>
      </footer>
    </div>
  );
}
