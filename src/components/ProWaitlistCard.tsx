"use client";

import { useState, type FormEvent } from "react";

interface ProWaitlistCardProps {
  source?: string;
}

export function ProWaitlistCard({ source = "create" }: ProWaitlistCardProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || status === "submitting") return;

    setStatus("submitting");
    setFeedback(null);

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, source }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: string }
        | null;

      if (!res.ok) {
        setStatus("error");
        setFeedback(data?.error ?? "Could not join the waitlist right now.");
        return;
      }

      setStatus("done");
      setEmail("");
      setFeedback(data?.message ?? "You're on the early-access list.");
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  };

  return (
    <section
      aria-label="Kissa Pro Credit Packs early access"
      className="rounded-[20px] border border-border bg-book-page p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-story text-[22px] leading-snug text-ink">
          Need 30+ chapters for PDFs &amp; notes?
        </h2>
        <span className="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
          ₹99 / ₹249
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        Early access for UPSC, NCERT, college textbooks, Substack essays, and indie manuscripts
        with full-cast voices and Memory Cards.
      </p>

      {status === "done" ? (
        <p
          role="status"
          className="mt-3.5 rounded-[12px] bg-[var(--hl-c-bg)] px-3 py-2 text-xs font-medium text-[var(--hl-c-text)]"
        >
          {feedback}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for Kissa Pro early access"
              className="h-9 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-3.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === "submitting" || !email.trim()}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent px-4 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "submitting" ? "Joining..." : "Notify me"}
            </button>
          </div>
          {status === "error" && feedback ? (
            <p role="alert" className="text-xs text-danger">
              {feedback}
            </p>
          ) : null}
        </form>
      )}
    </section>
  );
}
