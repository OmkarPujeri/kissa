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
      <div className="mb-8 flex items-center gap-2.5">
        <KissaMark size={30} />
        <span className="font-story text-[26px] tracking-[-0.025em] text-ink">kissa</span>
      </div>

      <div
        className="w-full rounded-[20px] border border-border bg-surface p-8 sm:p-10"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <h1 className="font-story text-3xl leading-[1.15] tracking-[-0.02em] text-ink sm:text-4xl">
          Something interrupted this chapter
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[15.5px] leading-[1.6] text-muted">
          The page ran into an unexpected error. Reload this view, or return to the bookshop
          library.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-accent px-6 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
          >
            Try again
          </button>
          <Link
            href="/listen"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-paper px-6 text-sm font-medium text-ink transition-colors hover:bg-paper-elevated"
          >
            Browse library
          </Link>
        </div>
      </div>
    </main>
  );
}
