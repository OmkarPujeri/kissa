"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGES, languageLabel, languageTag } from "@/lib/languages";
import type { LanguageCode } from "@/lib/schema";

interface LanguageMenuProps {
  activeLanguage: LanguageCode;
  translatingLang: LanguageCode | null;
  onSelectLanguage: (code: LanguageCode) => void;
}

export function LanguageMenu({ activeLanguage, translatingLang, onSelectLanguage }: LanguageMenuProps) {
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

        aria-expanded={open}
        aria-label={`Listening language ${languageLabel(activeLanguage)} (${languageTag(activeLanguage)}). Change language`}
        onClick={() => setOpen((prev) => !prev)}
        className={[
          "inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
          open
            ? "border-accent bg-paper-elevated text-ink"
            : "border-border-strong bg-surface text-ink hover:bg-paper-elevated",
        ].join(" ")}
      >
        {busy ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink border-t-transparent"
          />
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="text-ink"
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
          <span className="sm:hidden">{languageTag(activeLanguage)}</span>
          <span className="hidden sm:inline">{languageLabel(activeLanguage)}</span>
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
          className={["text-muted transition-transform duration-200", open ? "rotate-180" : ""].join(" ")}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open ? (
        <div
          role="group"
          aria-label="Choose listening language"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-[16px] border border-border bg-surface p-1.5 shadow-xl"
        >
          <p className="px-2.5 pb-1.5 pt-1 font-mono text-[10.5px] text-ink-muted">Translate chapter</p>
          <div className="space-y-0.5">
            {LANGUAGES.map((lang) => {
              const selected = lang.code === activeLanguage;
              return (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setOpen(false);
                    onSelectLanguage(lang.code);
                  }}
                  className={[
                    "flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer",
                    selected
                      ? "bg-paper-elevated font-medium text-ink"
                      : "text-muted hover:bg-paper-elevated/60 hover:text-ink",
                  ].join(" ")}
                >
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate text-ink">{lang.nativeLabel}</span>
                    {lang.nativeLabel !== lang.label ? (
                      <span className="text-[11px] font-normal text-ink-muted">{lang.label}</span>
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
                      className="shrink-0 text-ink"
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
