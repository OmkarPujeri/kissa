"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KissaMark } from "@/components/KissaMark";

interface SiteHeaderProps {
  active: "home" | "listen" | "interact" | "create" | "cards";
}

function ListenIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
    </svg>
  );
}

function CreateIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      <path d="M12 7v6" />
      <path d="M9 10h6" />
    </svg>
  );
}

function InteractIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M9 9v3" />
      <path d="M12 7v7" />
      <path d="M15 9v3" />
    </svg>
  );
}

function CardsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="18" x="5" y="3" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </svg>
  );
}

export function SiteHeader({ active }: SiteHeaderProps) {
  const pathname = usePathname();

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", "/");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const navItemClass = (isActive: boolean) =>
    [
      "inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors whitespace-nowrap",
      isActive
        ? "bg-white/12 text-ink"
        : "text-muted hover:bg-white/[0.05] hover:text-ink",
    ].join(" ");

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto grid h-16 w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        {/* Left: Brand icon + name, flush left */}
        <Link
          href="/"
          onClick={handleLogoClick}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 justify-self-start transition-opacity hover:opacity-90"
        >
          <KissaMark size={30} />
          <span className="font-story text-[25px] leading-none tracking-[-0.02em] text-ink">
            kissa
          </span>
        </Link>

        {/* Center: Mathematically centered page navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center justify-center gap-1 justify-self-center rounded-full border border-border bg-surface/65 p-1 md:flex"
        >
          <Link
            href="/listen"
            aria-current={active === "listen" ? "page" : undefined}
            className={navItemClass(active === "listen")}
          >
            <ListenIcon />
            <span>Listen</span>
          </Link>
          <Link
            href="/interact"
            aria-current={active === "interact" ? "page" : undefined}
            className={navItemClass(active === "interact")}
          >
            <InteractIcon />
            <span>Interact</span>
          </Link>
          <Link
            href="/cards"
            aria-current={active === "cards" ? "page" : undefined}
            className={navItemClass(active === "cards")}
          >
            <CardsIcon />
            <span>Memory Cards</span>
          </Link>
        </nav>

        {/* Right: Primary MVP action, flush right */}
        <div className="flex shrink-0 items-center justify-end gap-2 justify-self-end">
          <Link
            href="/cards"
            aria-label="Memory Cards"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong px-3 text-xs font-medium text-ink transition-colors hover:border-ink/40 hover:bg-white/5 md:hidden"
          >
            <CardsIcon />
            <span>Cards</span>
          </Link>
          <Link
            href="/create"
            aria-current={active === "create" ? "page" : undefined}
            className={[
              "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition-all sm:px-5",
              active === "create"
                ? "bg-accent-hover text-accent-ink ring-2 ring-accent/40"
                : "bg-accent text-accent-ink hover:bg-accent-hover",
            ].join(" ")}
          >
            <CreateIcon />
            <span className="sm:hidden">Create</span>
            <span className="hidden sm:inline">Create Audiobook</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
