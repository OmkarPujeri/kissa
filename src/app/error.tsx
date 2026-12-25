"use client";

import Link from "next/link";
import { useEffect } from "react";
import { KissaMark } from "@/components/KissaMark";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Kissa route error:", error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center px-6 py-20 text-center"
    >
      <div className="mb-6 flex items-center gap-2.5">
        <KissaMark size={36} />
        <span className="font-story text-2xl tracking-[-0.02em] text-ink">kissa</span>
      </div>

      <div
        className="w-full rounded-2xl border border-border-strong bg-surface/90 p-8 sm:p-10"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
          Playback interrupted
        </p>
        <h1 className="mt-3 font-story text-3xl leading-tight text-ink sm:text-4xl">
          Something went wrong on this page
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          The page hit an unexpected error. Try reloading this view, or jump straight back to the
          library.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
          >
            Try again
          </button>
          <Link
            href="/listen"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-paper px-6 text-sm font-semibold text-ink transition-colors hover:bg-paper-elevated"
          >
            Browse library
          </Link>
        </div>
      </div>
    </main>
  );
}
