import type { Metadata } from "next";
import { CardsShelfClient } from "@/components/CardsShelfClient";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Memory cards",
  description: "Spaced-repetition archival notes of what you remembered and points worth revisiting.",
};

export default function CardsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader active="cards" />

      <main id="main-content" className="site-width flex-1 space-y-8 py-10 sm:py-14">
        <header className="space-y-2">
          <h1 className="font-story text-[38px] leading-[1.08] tracking-tight sm:text-[50px]">
            Memory cards
          </h1>
          <p className="max-w-[65ch] leading-relaxed text-muted">
            Revisit what you remembered and the details you missed. Cards are saved in this browser.
          </p>
        </header>
        <CardsShelfClient />
      </main>

      <SiteFooter />
    </div>
  );
}
