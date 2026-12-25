"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGES, languageTag } from "@/lib/languages";
import type { LanguageCode } from "@/lib/schema";

interface LanguageMenuProps {
  activeLanguage: LanguageCode;
  translatingLang: LanguageCode | null;
  onSelectLanguage: (code: LanguageCode) => void;
}

/**
 * Apple-style Translate toolbar button + frosted popover menu.
 * Replaces multi-pill clutter with progressive disclosure.
 */
export function LanguageMenu({
  activeLanguage,
  translatingLang,
  onSelectLanguage,
}: LanguageMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const busy = Boolean(translatingLang);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Listen language: ${languageTag(activeLanguage)}. Open translate menu`}
        onClick={() => setOpen((prev) => !prev)}
        className={[
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
          open
            ? "border-accent/60 bg-accent-soft text-ink"
            : "border-border-strong bg-surface/85 text-ink hover:border-ink/35 hover:bg-paper-elevated",
        ].join(" ")}
      >
        {busy ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent border-t-transparent"
          />
        ) : (
          /* Clean SF-Symbols-inspired Translate glyph */
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="text-accent"
          >
            <path d="m5 8 6 6" />
            <path d="m4 14 6-6 2-3" />
            <path d="M2 5h12" />
            <path d="M7 2h1" />
            <path d="m22 22-5-10-5 10" />
            <path d="M14 18h6" />
          </svg>
        )}
        <span className="font-mono text-[11px] uppercase tracking-[0.04em]">
          {languageTag(activeLanguage)}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={[
            "text-muted transition-transform duration-200",
            open ? "rotate-180" : "",
          ].join(" ")}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Choose listening language"
          className="script-swap absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-xl border border-border-strong bg-[#0E1B2E]/95 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          <p className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
            Translate chapter
          </p>
          <div className="space-y-0.5">
            {LANGUAGES.map((lang) => {
              const selected = lang.code === activeLanguage;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setOpen(false);
                    onSelectLanguage(lang.code);
                  }}
                  className={[
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer",
                    selected
                      ? "bg-accent-soft font-semibold text-ink"
                      : "text-ink/85 hover:bg-white/[0.06] hover:text-ink",
                  ].join(" ")}
                >
                  <span className="flex items-baseline gap-2 min-w-0">
                    <span className="truncate">{lang.nativeLabel}</span>
                    {lang.nativeLabel !== lang.label ? (
                      <span className="text-[11px] font-normal text-muted">{lang.label}</span>
                    ) : null}
                  </span>
                  {selected ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="shrink-0 text-accent"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
