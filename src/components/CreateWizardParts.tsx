"use client";

import { LANGUAGES } from "@/lib/languages";
import type { LanguageCode } from "@/lib/schema";

export type SourceMode = "pdf" | "paste" | "sample";

const MODES: Array<{ value: SourceMode; label: string }> = [
  { value: "pdf", label: "PDF or photo" },
  { value: "paste", label: "Paste text" },
  { value: "sample", label: "Sample" },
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
      className="grid grid-cols-3 gap-1 rounded-full bg-paper-elevated p-1"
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
              "h-11 rounded-full px-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50",
              selected ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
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
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Output language">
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
              "rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:opacity-50",
              selected
                ? "border-accent bg-accent text-accent-ink"
                : "border-border bg-paper hover:border-border-strong",
            ].join(" ")}
          >
            <span className="block font-story text-[21px] leading-none">{lang.nativeLabel}</span>
            <span className="mt-2 block text-xs">
              {lang.code === "hinglish"
                ? "Hindi + English"
                : lang.code === "en-IN"
                  ? "Indian English"
                  : lang.label}
            </span>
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
  hint?: string;
  id?: string;
}) {
  return (
    <div className="mb-4 flex items-baseline gap-3">
      <span className="font-mono text-[13px] font-medium text-ink-muted tabular-nums">{number}.</span>
      <div>
        <h2 id={id} className="font-story text-[26px] leading-tight text-ink">
          {title}
        </h2>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
    </div>
  );
}
