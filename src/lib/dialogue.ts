import type { Delivery } from "./performance";

interface ScriptLine {
  speaker_id: string;
  text: string;
  delivery?: Delivery;
  pace: number;
  pause_after_ms: number;
}

// The script often drops quotation marks. Keep the offsets of the spoken
// phrases in the unquoted source, including dialogue interrupted by prose.
function quotedPassage(text: string) {
  const pattern = /“([^”\n]+)”|"([^"\n]+)"|‘([^\n]+?)’(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])'([^\n]+?)'(?![\p{L}\p{N}])/gu;
  const quotes: { start: number; end: number }[] = [];
  let plain = "";
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    plain += text.slice(cursor, match.index);
    const start = plain.length;
    plain += (match[1] ?? match[2] ?? match[3] ?? match[4]).trim();
    quotes.push({ start, end: plain.length });
    cursor = match.index + match[0].length;
  }
  return { plain: plain + text.slice(cursor), quotes };
}

// Require an unambiguous match for the entire line. Preserve the script's
// segmentation for translations, partial quotations and repeated exchanges.
export function separateNarration(source: string, line: ScriptLine): ScriptLine[] {
  if (line.speaker_id === "narrator") return [line];
  const { plain, quotes } = quotedPassage(source);
  const words = quotedPassage(line.text.trim()).plain;
  const from = plain.indexOf(words);
  if (from < 0 || from !== plain.lastIndexOf(words)) return [line];
  const to = from + words.length;
  const parts: ScriptLine[] = [];
  let cursor = from;
  const addNarration = (end: number) => {
    const prose = plain.slice(cursor, end).trim();
    if (prose) parts.push({
      speaker_id: "narrator", text: prose, delivery: "natural", pace: 1, pause_after_ms: 130,
    });
  };
  for (const { start, end } of quotes) {
    if (end <= from || start >= to) continue;
    if (start < from || end > to || start === end) return [line];
    addNarration(start);
    parts.push({ ...line, text: plain.slice(start, end), pause_after_ms: 130 });
    cursor = end;
  }
  addNarration(to);
  if (parts.length < 2) return [line];
  parts[parts.length - 1].pause_after_ms = line.pause_after_ms;
  return parts;
}

// Keep paragraph and sentence endings intact when possible. A long paragraph
// still needs a bounded scripting request, even if it has no blank lines.
export function splitPassage(text: string, limit: number): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > limit) {
    // Leave enough text in the final request to give the model some context.
    const end = Math.min(limit, rest.length - Math.floor(limit / 4));
    const head = rest.slice(0, end + 1);
    const paragraph = head.lastIndexOf("\n\n");
    const sentence = Array.from(head.matchAll(/[.!?।…]["”’']?(?=\s)/gu)).pop();
    const stop = sentence ? sentence.index + sentence[0].length : 0;
    const space = Math.max(head.lastIndexOf(" "), head.lastIndexOf("\n"));
    const cut = paragraph >= limit / 2 ? paragraph
      : stop >= limit / 3 ? stop
      : head.lastIndexOf(", ") >= limit / 3 ? head.lastIndexOf(", ") + 1
      : space > 0 ? space : end;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trimStart();
  }
  if (rest) parts.push(rest);
  return parts;
}
