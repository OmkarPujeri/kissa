export const MAX_BOOK_CHARS = 48_000;
export const PART_TARGET_CHARS = 3_600;
export const PART_HARD_LIMIT = 3_900;

export interface RawBookPart {
  index: number;
  label: string;
  text: string;
}

const HEADING_RE = /^(?:chapter|part|section|book|act|अध्याय|भाग|प्रकरण)\s+[0-9ivxlcdm]+[^\n]{0,60}$/i;

function splitParagraphAtBoundary(para: string, maxLen: number): string[] {
  const trimmed = para.trim();
  if (trimmed.length <= maxLen) return [trimmed];
  const out: string[] = [];
  let rest = trimmed;
  while (rest.length > maxLen) {
    const slice = rest.slice(0, maxLen);
    const cut = Math.max(
      slice.lastIndexOf(". "),
      slice.lastIndexOf("। "),
      slice.lastIndexOf("? "),
      slice.lastIndexOf("! "),
      slice.lastIndexOf("\n"),
      slice.lastIndexOf(" "),
    );
    const idx = cut > Math.floor(maxLen * 0.55) ? cut + 1 : maxLen;
    out.push(rest.slice(0, idx).trim());
    rest = rest.slice(idx).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/**
 * Splits a long PDF or pasted book (up to 48,000 chars) into coherent parts
 * that each fit cleanly inside /api/ingest's 4,000-character budget.
 * Respects chapter headings and paragraph boundaries.
 */
export function splitBookIntoParts(rawText: string): RawBookPart[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim().slice(0, MAX_BOOK_CHARS);
  if (!normalized) return [];
  if (normalized.length <= PART_HARD_LIMIT) {
    return [{ index: 0, label: "Part 1", text: normalized }];
  }

  const rawParagraphs = normalized
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const paragraphs: string[] = [];
  for (const para of rawParagraphs) {
    if (para.length > PART_TARGET_CHARS) {
      paragraphs.push(...splitParagraphAtBoundary(para, PART_TARGET_CHARS));
    } else {
      paragraphs.push(para);
    }
  }

  const parts: RawBookPart[] = [];
  let current = "";
  let currentHeading: string | null = null;

  const flush = () => {
    const text = current.trim();
    if (!text) return;
    const index = parts.length;
    parts.push({
      index,
      label: currentHeading ? currentHeading : `Part ${index + 1}`,
      text,
    });
    current = "";
    currentHeading = null;
  };

  for (const para of paragraphs) {
    const firstLine = para.split("\n")[0]?.trim() ?? "";
    const isHeading = HEADING_RE.test(firstLine);

    // Start a fresh part when encountering a chapter heading after enough content.
    if (isHeading && current.length >= 1200) {
      flush();
      currentHeading = firstLine.slice(0, 48);
      current = para;
      continue;
    }

    if (current && current.length + para.length + 2 > PART_TARGET_CHARS) {
      flush();
    }

    if (!current && isHeading) {
      currentHeading = firstLine.slice(0, 48);
    }
    current = current ? `${current}\n\n${para}` : para;
  }

  flush();

  // Merge a tiny trailing tail (< 450 chars) into the previous part if it fits under PART_HARD_LIMIT.
  if (parts.length > 1) {
    const last = parts[parts.length - 1];
    const prev = parts[parts.length - 2];
    if (last.text.length < 450 && prev.text.length + last.text.length + 2 <= PART_HARD_LIMIT) {
      prev.text = `${prev.text}\n\n${last.text}`;
      parts.pop();
    }
  }

  return parts.map((p, idx) => ({ ...p, index: idx }));
}
