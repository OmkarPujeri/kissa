import Link from "next/link";
import { KissaMark } from "@/components/KissaMark";

interface SiteHeaderProps {
  active: "stories" | "create" | "cards";
}

export function SiteHeader({ active }: SiteHeaderProps) {
  const linkClass = (isActive: boolean) =>
    [
      "px-3 h-10 inline-flex items-center text-sm transition-colors whitespace-nowrap",
      isActive
        ? "font-semibold text-ink border-b-2 border-ink"
        : "font-medium text-muted hover:text-ink",
    ].join(" ");

  return (
    <header className="sticky top-0 z-20 bg-[#fffcf6]/90 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px] shrink-0">
          <KissaMark size={32} />
          <span className="font-story text-[23px] text-ink tracking-tight">Kissa</span>
        </Link>

        <nav aria-label="Primary" className="hidden sm:flex items-center gap-3">
          <Link href="/" className={linkClass(active === "stories")}>
            Listen
          </Link>
          <Link href="/create" className={linkClass(active === "create")}>
            Create
          </Link>
          <Link href="/cards" className={linkClass(active === "cards")}>
            Cards
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cards"
            className="sm:hidden px-2.5 h-9 inline-flex items-center text-sm font-medium text-muted hover:text-ink"
          >
            Cards
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center justify-center rounded-full bg-accent text-accent-ink px-4 h-9 text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap"
          >
            Create audiobook
          </Link>
        </div>
      </div>
    </header>
  );
}
