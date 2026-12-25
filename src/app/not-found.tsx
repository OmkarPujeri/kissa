import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="home" />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center"
      >
        <div
          className="w-full rounded-2xl border border-border-strong bg-surface/90 p-8 sm:p-10"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">404</p>
          <h1 className="mt-3 font-story text-3xl leading-tight text-ink sm:text-4xl">
            That chapter isn&apos;t on the shelf
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
            The link may have expired or the story ID may be invalid. Pick a pre-cached audiobook
            from the library or cast your own chapter.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/listen"
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Browse library
            </Link>
            <Link
              href="/create"
              className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-paper px-6 text-sm font-semibold text-ink transition-colors hover:bg-paper-elevated"
            >
              Create audiobook
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
