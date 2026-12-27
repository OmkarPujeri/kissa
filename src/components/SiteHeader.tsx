"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { KissaMark } from "@/components/KissaMark";
import { Plus } from "lucide-react";
import { countDueCards } from "@/lib/memory";

interface SiteHeaderProps {
  active: "home" | "listen" | "interact" | "create" | "cards";
}

export function SiteHeader({ active }: SiteHeaderProps) {
  const pathname = usePathname();
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    const refresh = () => setDueCount(countDueCards());
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [pathname]);

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", "/");
      }
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <header className="border-b border-border">
      <div className="site-width flex h-16 items-center gap-2 sm:h-[76px] sm:gap-10">
        <Link
          href="/"
          aria-label="Kissa home"
          onClick={handleLogoClick}
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2"
        >
          <KissaMark size={31} />
          <span className="font-story pt-1 text-[30px] leading-none tracking-tight max-[359px]:hidden">
            kissa
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="flex flex-1 items-center gap-2 text-[13px] sm:gap-7 sm:text-sm"
        >
          <Link
            className="nav-item min-w-11 text-center"
            href="/listen"
            aria-current={active === "listen" ? "page" : undefined}
          >
            Library
          </Link>
          <Link
            href="/cards"
            className="nav-item min-w-11 text-center whitespace-nowrap"
            aria-current={active === "cards" ? "page" : undefined}
          >
            <span className="hidden sm:inline">Memory cards</span>
            <span className="sm:hidden">Cards</span>
            {dueCount > 0 && (
              <span
                className="ml-1 rounded-full bg-accent px-1.5 text-xs text-accent-ink"
                aria-label={dueCount + " due"}
              >
                {dueCount}
              </span>
            )}
          </Link>
        </nav>
        <Link
          href="/create"
          aria-current={active === "create" ? "page" : undefined}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border-strong px-3 text-[13px] font-medium transition-colors hover:bg-paper-elevated sm:px-4 sm:text-sm"
        >
          <Plus size={16} />
          <span>
            Create<span className="hidden sm:inline"> audiobook</span>
          </span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="site-width flex flex-wrap items-center justify-between gap-5 py-7 text-sm text-muted">
        <Link href="/" className="font-story text-2xl text-ink">
          kissa
        </Link>
        <Link className="hover:text-ink" href="/interact">
          How to ask a character
        </Link>
        <span>Voices by Sarvam AI</span>
      </div>
    </footer>
  );
}
