"use client";

import { useEffect, useMemo, useRef, useState, useId, useLayoutEffect, type ReactNode } from "react";
import { Bookmark, ChevronLeft, ChevronRight, Highlighter, Link2, List, X } from "lucide-react";
import type { Character, LanguageCode } from "@/lib/schema";
import { toSarvamLanguageCode } from "@/lib/languages";
import { resolveCharacterColor, type SegmentItem } from "@/lib/types";
import { Ink, Ribbon } from "./BookPage";
import { usePageTurn } from "./usePageTurn";

interface ScriptViewProps {
  actions: ReactNode;
  title: string;
  author?: string;
  language: LanguageCode;
  characters: Character[];
  segments: SegmentItem[];
  currentIndex: number;
  isPlaying: boolean;
  lineProgress: number;
  onSelectSegment: (index: number) => void;
  onJump: (index: number) => void;
  onCopyLineLink: (index: number) => Promise<void>;
}

type Mark = { start: number; end: number };
type Marks = { bookmark: number | null; highlights: Record<string, Mark> };
const empty: Marks = { bookmark: null, highlights: {} };

function readMarks(key: string): Marks {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!data || typeof data.highlights !== "object" || !data.highlights || Array.isArray(data.highlights))
      return empty;
    for (const mark of Object.values(data.highlights) as Mark[]) {
      if (
        !mark ||
        !Number.isInteger(mark.start) ||
        !Number.isInteger(mark.end) ||
        mark.start < 0 ||
        mark.end <= mark.start
      )
        return empty;
    }
    return {
      bookmark: Number.isInteger(data.bookmark) ? data.bookmark : null,
      highlights: data.highlights,
    };
  } catch {
    return empty;
  }
}

function quote(segment: SegmentItem) {
  return segment.speakerId !== "narrator" && !/^[“‘"']/u.test(segment.text.trim());
}

// Measure in the actual reader font. A voice line stays together so that
// bookmarks, playback and shared links still point at the same passage.
function usePagination(segments: SegmentItem[], language: LanguageCode) {
  const measure = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][]>([]);
  useLayoutEffect(() => {
    const sample = measure.current;
    const space = area.current;
    if (!space || !sample) return;
    const reflow = () => {
      const available = space.getBoundingClientRect().height;
      if (!available) return;
      const next: number[][] = [];
      let used = 0;
      Array.from(sample.children).forEach((child, i) => {
        const height = child.getBoundingClientRect().height;
        if (!next.length || used + height > available) {
          next.push([]);
          used = 0;
        }
        next[next.length - 1].push(i);
        used += height;
      });
      setPages((old) =>
        old.length === next.length && next.every((p, i) => p[0] === old[i][0] && p.length === old[i].length)
          ? old
          : next,
      );
    };
    reflow();
    const observer = new ResizeObserver(reflow);
    observer.observe(space);
    observer.observe(sample);
    document.fonts.addEventListener("loadingdone", reflow);
    return () => {
      document.fonts.removeEventListener("loadingdone", reflow);
      observer.disconnect();
    };
  }, [segments, language]);
  const sample = useMemo(
    () => (
      <div ref={measure} className="typesetter" inert aria-hidden="true">
        {segments.map((seg) => (
          <div key={seg.id} className="passage-text font-typewriter" data-quote={quote(seg)}>
            {seg.text}
          </div>
        ))}
      </div>
    ),
    [segments],
  );
  return { pages, area, sample };
}

export function ScriptView({
  actions,
  title,
  author,
  language,
  characters,
  segments,
  currentIndex,
  isPlaying,
  lineProgress,
  onSelectSegment,
  onJump,
  onCopyLineLink,
}: ScriptViewProps) {
  const idPrefix = useId();
  const key = "kissa:marks:" + segments[0]?.storyId;
  const [marks, setMarks] = useState<Marks>(empty);
  const [message, setMessage] = useState("");
  const savedDialog = useRef<HTMLDialogElement>(null);
  const pendingHighlight = useRef<{ id: string; mark: Mark } | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { pages, area, sample } = usePagination(segments, language);
  const page = pages.findIndex((lines) => lines.includes(currentIndex));
  const { sheet, layer } = usePageTurn(page, pages);
  const lines = pages[page] ?? [];
  const markedHere = marks.bookmark === currentIndex;
  const markKey = (i: number) => language + ":" + segments[i].id;
  const marked = segments.flatMap((_, i) => (marks.highlights[markKey(i)] ? [i] : []));

  useEffect(() => {
    const refresh = () => setMarks(readMarks(key));
    queueMicrotask(refresh);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2700);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    function turnWithKey(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        !(e.target instanceof HTMLElement) ||
        e.target.closest("input, textarea, select, [contenteditable]")
      )
        return;
      const inNav = e.target.closest(".page-navigation");
      const delta =
        e.key === "PageDown" || (inNav && e.key === "ArrowRight")
          ? 1
          : e.key === "PageUp" || (inNav && e.key === "ArrowLeft")
            ? -1
            : 0;
      if (!delta) return;
      const box = area.current?.nextElementSibling?.querySelector(".printed-lines");
      if (
        box &&
        (delta > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0)
      ) {
        e.preventDefault();
        box.scrollBy(0, delta * box.clientHeight);
        return;
      }
      if (pages[page + delta]) {
        e.preventDefault();
        onJump(pages[page + delta][0]);
      }
    }
    window.addEventListener("keydown", turnWithKey);
    return () => window.removeEventListener("keydown", turnWithKey);
  }, [page, pages, onJump, area]);

  function save(next: Marks, notice: string) {
    setMarks(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setMessage(notice);
    } catch {
      setMessage("Storage unavailable. Marks will only last until you leave.");
    }
  }

  function selectedWords(i: number) {
    const selection = window.getSelection();
    const el = document.getElementById(idPrefix + "-passage-" + i);
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (range && el && !range.collapsed && el.contains(range.commonAncestorContainer)) {
      const before = range.cloneRange();
      before.selectNodeContents(el);
      before.setEnd(range.startContainer, range.startOffset);
      const start = before.toString().length;
      return { start, end: start + range.toString().length };
    }
    return null;
  }

  function highlight(i: number, captured?: Mark) {
    const highlights = { ...marks.highlights };
    const id = markKey(i);
    const selection = captured ?? selectedWords(i);
    if (selection) {
      highlights[id] = selection;
      window.getSelection()?.removeAllRanges();
    } else if (highlights[id]) {
      delete highlights[id];
    } else {
      highlights[id] = { start: 0, end: segments[i].text.length };
    }
    save({ ...marks, highlights }, highlights[id] ? "Highlight saved" : "Highlight removed");
  }

  function go(i: number) {
    savedDialog.current?.close();
    onJump(i);
  }

  if (!segments.length)
    return (
      <p role="alert">No text is available for this chapter. Return to the library to open another.</p>
    );

  return (
    <>
      <div className="reading-tools text-muted">
        <button
          className="tool-button"
          aria-haspopup="dialog"
          onClick={() => savedDialog.current?.showModal()}
        >
          <List size={17} /> Saved {marked.length + Number(marks.bookmark !== null) || ""}
        </button>
        {actions}
      </div>
      <dialog className="reader-dialog" aria-label="Saved passages" ref={savedDialog}>
        <section className="space-y-3 p-5 text-sm">
          <div className="flex justify-between items-center">
            <h2 className="font-story text-2xl">Saved passages</h2>
            <button className="tool-button" onClick={() => savedDialog.current?.close()}>
              <X size={16} /> Back to book
            </button>
          </div>
          <p className="text-muted">
            Tap a line to listen. Use the ribbon to bookmark your place. Select words in a line and tap its
            marker to highlight them, or tap the marker to save the whole line.
          </p>
          {marks.bookmark !== null && segments[marks.bookmark] && (
            <button className="tool-button" onClick={() => go(marks.bookmark!)}>
              <Bookmark size={16} /> Go to bookmark · Line {marks.bookmark + 1}
            </button>
          )}
          {marked.map((i) => {
            const { start, end } = marks.highlights[markKey(i)];
            return (
              <div key={i} className="flex items-center gap-2">
                <button
                  className="min-w-0 flex-1 truncate py-2 text-left hover:underline"
                  onClick={() => go(i)}
                >
                  Line {i + 1} · {segments[i].text.slice(start, end)}
                </button>
                <button
                  className="tool-button"
                  aria-label={"Remove highlight from line " + (i + 1)}
                  onClick={() => highlight(i)}
                >
                  <X size={16} />
                </button>
              </div>
            );
          })}
          <p className="text-xs text-muted">
            Saved in this browser. Highlights are shown for the current language.
          </p>
        </section>
      </dialog>
      <article
        className="open-volume"
        aria-busy={!pages.length}
        inert={!pages.length}
        aria-label="Story manuscript"
        onTouchStart={(event) => {
          const point = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start || window.getSelection()?.toString()) return;
          const point = event.changedTouches[0];
          const dx = point.clientX - start.x;
          if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(point.clientY - start.y)) return;
          const target = pages[page + (dx < 0 ? 1 : -1)];
          if (target) go(target[0]);
        }}
      >
        <div className="paper-stack" lang={toSarvamLanguageCode(language)}>
          <div className="turn-layer" aria-hidden="true" inert ref={layer} />
          <div className="print-area" ref={area}>
            {sample}
          </div>
          <div className="paper-face" key={language + ":" + page} ref={sheet}>
            <div className="running-head font-story">
              <span>{author || title}</span>
            </div>
            <div className="printed-lines">
              {lines.map((i) => {
                const seg = segments[i];
                const active = i === currentIndex;
                const speaker = characters.find((c) => c.id === seg.speakerId);
                const mark = marks.highlights[markKey(i)];
                const color = speaker
                  ? resolveCharacterColor(speaker, Math.max(0, characters.indexOf(speaker) - 1))
                  : "ink";
                return (
                  <div key={seg.id} className="passage" data-current={active}>
                    <div className="line-tools">
                      <button
                        title="Copy link to this line"
                        aria-label={"Copy link to line " + (i + 1)}
                        onClick={() =>
                          void onCopyLineLink(i).then(
                            () => setMessage("Line link copied"),
                            () => setMessage("Clipboard unavailable. Allow access and try again."),
                          )
                        }
                      >
                        <Link2 size={16} />
                      </button>
                      <button
                        aria-pressed={!!mark}
                        title={mark ? "Remove highlight" : "Highlight selection or line"}
                        aria-label={"Highlight line " + (i + 1)}
                        onPointerDown={(e) => {
                          // Touch browsers can collapse the range before firing click.
                          const mark = selectedWords(i);
                          pendingHighlight.current = mark ? { id: markKey(i), mark } : null;
                          if (mark) e.preventDefault();
                        }}
                        onPointerCancel={() => {
                          pendingHighlight.current = null;
                        }}
                        onClick={(e) => {
                          const saved = pendingHighlight.current;
                          pendingHighlight.current = null;
                          highlight(i, e.detail && saved?.id === markKey(i) ? saved.mark : undefined);
                        }}
                      >
                        <Highlighter size={16} />
                      </button>
                    </div>
                    <button
                      data-quote={quote(seg)}
                      id={idPrefix + "-passage-" + i}
                      className="passage-text font-typewriter"
                      title={
                        active && isPlaying
                          ? "Pause"
                          : "Play this line · " + (speaker?.name ?? seg.speakerId)
                      }
                      lang={toSarvamLanguageCode(language)}
                      aria-current={active}
                      onClick={() => {
                        if (!window.getSelection()?.toString()) onSelectSegment(i);
                      }}
                    >
                      <Ink color={color} progress={active && isPlaying ? Math.max(3, lineProgress) : 0}>
                        {mark ? (
                          <>
                            {seg.text.slice(0, mark.start)}
                            <span className="saved-ink">{seg.text.slice(mark.start, mark.end)}</span>
                            {seg.text.slice(mark.end)}
                          </>
                        ) : (
                          seg.text
                        )}
                      </Ink>
                    </button>
                  </div>
                );
              })}
            </div>
            <span className="folio-number font-story" aria-hidden="true">
              {page + 1}
            </span>
          </div>
        </div>
        <Ribbon
          saved={markedHere}
          label={markedHere ? "Remove bookmark" : "Bookmark line " + (currentIndex + 1)}
          onClick={() =>
            save(
              { ...marks, bookmark: markedHere ? null : currentIndex },
              markedHere ? "Bookmark removed" : "Bookmarked line " + (currentIndex + 1),
            )
          }
        />
      </article>
      <nav className="page-navigation" aria-label="Book pages">
        <button
          className="tool-button"
          disabled={page <= 0}
          aria-label="Previous page"
          onClick={() => go(pages[page - 1][0])}
        >
          <ChevronLeft size={18} /> <span>Previous</span>
        </button>
        <span className="font-story text-lg italic text-muted" aria-live="polite">
          {pages.length ? "Page " + (page + 1) + " of " + pages.length : "Preparing pages…"}
        </span>
        <button
          className="tool-button"
          disabled={page < 0 || page >= pages.length - 1}
          aria-label="Next page"
          onClick={() => go(pages[page + 1][0])}
        >
          <span>Next</span> <ChevronRight size={18} />
        </button>
      </nav>
      <p className="mark-notice" role="status">
        {message}
      </p>
    </>
  );
}
