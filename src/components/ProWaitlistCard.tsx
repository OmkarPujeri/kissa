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
      setFeedback(data?.message ?? "You're on the early-access list!");
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  };

  return (
    <section
      aria-label="Kissa Pro Credit Packs early access"
      className="rounded-lg border border-accent/30 bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
          Coming soon · Pro Packs
        </span>
        <span className="font-mono text-[11px] text-muted">₹99 / ₹249</span>
      </div>

      <h2 className="mt-2 font-story text-[22px] leading-snug text-ink">
        Need 30+ chapters for PDFs &amp; notes?
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        Turn UPSC, NCERT, college textbooks, Substack essays, or your own manuscripts into
        4-language full-cast audiobooks with Memory Cards.
      </p>

      {status === "done" ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-teal/30 bg-teal/10 px-3 py-2 text-xs font-medium text-teal"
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
              className="h-9 min-w-0 flex-1 rounded-md border border-border-strong bg-paper px-3 text-xs text-ink placeholder:text-muted/75 focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === "submitting" || !email.trim()}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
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
