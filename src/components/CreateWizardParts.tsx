"use client";

import { LANGUAGES } from "@/lib/languages";
import type { LanguageCode } from "@/lib/schema";

export type SourceMode = "pdf" | "paste" | "sample";

const MODES: Array<{ value: SourceMode; label: string }> = [
  { value: "pdf", label: "Upload PDF / Photo" },
  { value: "paste", label: "Paste Text" },
  { value: "sample", label: "Try Sample Chapter" },
];

export function SourceModeTabs({
  mode,
  onChange,
  disabled,
}: {
  mode: SourceMode;
  onChange: (mode: SourceMode) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-1 gap-1.5 rounded-xl border border-border bg-paper/75 p-1.5 sm:grid-cols-3"
      role="group"
      aria-label="Source material"
    >
      {MODES.map((item) => {
        const selected = item.value === mode;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(item.value)}
            className={[
              "h-10 rounded-lg px-3 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50",
              selected
                ? "bg-accent font-semibold text-accent-ink"
                : "text-muted hover:bg-surface hover:text-ink",
            ].join(" ")}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function LanguageCardGrid({
  value,
  onChange,
  disabled,
}: {
  value: LanguageCode;
  onChange: (value: LanguageCode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Output language">
      {LANGUAGES.map((lang) => {
        const selected = lang.code === value;
        return (
          <button
            key={lang.code}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(lang.code)}
            className={[
              "group rounded-xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50",
              selected
                ? "border-accent bg-accent-soft"
                : "border-border-strong bg-paper/60 hover:-translate-y-0.5 hover:border-ink/35",
            ].join(" ")}
          >
            <span className="flex items-start justify-between gap-3">
              <span>
                <span className="block font-story text-[24px] leading-none text-ink">
                  {lang.nativeLabel}
                </span>
                <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  {lang.label} · {lang.tag}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={[
                  "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                  selected
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-border-strong bg-surface",
                ].join(" ")}
              >
                {selected ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : null}
              </span>
            </span>
            <span className="mt-3 block text-sm leading-[1.55] text-muted">{lang.blurb}</span>
          </button>
        );
      })}
    </div>
  );
}

export function StepHeading({
  number,
  title,
  hint,
  id,
}: {
  number: string;
  title: string;
  hint: string;
  id?: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-[11px] font-semibold text-accent ring-1 ring-accent/35">
        {number}
      </span>
      <div>
        <h2 id={id} className="font-story text-[26px] leading-none text-ink">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      </div>
    </div>
  );
}

const STEPS = [
  "Extracting text",
  "Detecting characters",
  "Casting voices",
  "Ready to listen",
];

export function GenerationStepper({ active }: { active: number }) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Generation progress">
      {STEPS.map((label, idx) => {
        const done = idx < active;
        const current = idx === active;
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className={[
              "rounded-xl border px-3 py-2.5",
              done || current
                ? "border-border-strong bg-paper-elevated"
                : "border-border bg-paper/55",
            ].join(" ")}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={[
                  "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold",
                  done
                    ? "bg-teal text-paper"
                    : current
                      ? "bg-accent text-accent-ink"
                      : "border border-border-strong text-muted",
                ].join(" ")}
              >
                {done ? "✓" : idx + 1}
              </span>
              <span className={["text-xs font-medium", current ? "text-ink" : "text-muted"].join(" ")}>
                {label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
