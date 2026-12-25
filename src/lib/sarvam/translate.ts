import { sarvamFetch, sarvamHeaders, SarvamError } from "./client";
import { chatCompletion } from "./llm";
import { toSarvamLanguageCode } from "../languages";
import type { LanguageCode, SarvamLanguageCode } from "../schema";

interface MayuraResponse {
  translated_text?: string;
  request_id?: string;
}

/**
 * Translates a single text segment using Sarvam Mayura (mayura:v1)
 * for native English, Hindi, and Marathi translation.
 */
async function translateWithMayura(
  text: string,
  sourceLanguage: SarvamLanguageCode,
  targetLanguage: SarvamLanguageCode,
): Promise<string> {
  if (sourceLanguage === targetLanguage) return text;

  const res = await sarvamFetch("/translate", {
    method: "POST",
    headers: sarvamHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      input: text,
      source_language_code: sourceLanguage,
      target_language_code: targetLanguage,
      model: "mayura:v1",
      mode: "classic-colloquial",
      enable_preprocessing: true,
    }),
  });

  const data = (await res.json()) as MayuraResponse;
  if (typeof data.translated_text !== "string" || !data.translated_text.trim()) {
    throw new SarvamError(
      "Sarvam Mayura returned empty translation",
      res.status,
      undefined,
      data.request_id,
    );
  }
  return data.translated_text.replaceAll("—", ", ").trim();
}

/**
 * Adapts story segments into natural conversational Hinglish via Sarvam 105B
 * (Devanagari for Hindi words, Latin for everyday English words) instead of Mayura,
 * preserving character voice, line count, and zero spoilers.
 */
async function adaptBatchToHinglish(
  lines: Array<{ id: string; text: string }>,
): Promise<Map<string, string>> {
  const numbered = lines.map((line, i) => `${i + 1}. ${line.text}`).join("\n");

  const llm = await chatCompletion({
    model: "sarvam-105b-conversations",
    maxTokens: 2048,
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content: [
          "You adapt audiobook script lines into natural, conversational Indian Hinglish.",
          "Rules:",
          "- Write Hindi words in Devanagari script and naturally mix everyday English words in Latin script (e.g., 'Alice अपनी sister के साथ river bank पर बैठकर बहुत bored हो रही थी।').",
          "- Do NOT output pure formal Hindi; keep modern English words like 'plan', 'time', 'watch', 'book', 'pocket', 'story', 'late', 'curious' in Latin script where Indians naturally use them.",
          "- Preserve the exact meaning, speaker tone, and emotion of each line.",
          "- Never add new plot details, commentary, or em dashes.",
          "- Return a valid JSON array of strings with the EXACT same length and order as the input lines.",
          "- Output ONLY the JSON array, no markdown fences or extra text.",
        ].join("\n"),
      },
      {
        role: "user",
        content: `Adapt these ${lines.length} lines into natural Hinglish:\n${numbered}`,
      },
    ],
  });

  const raw = llm.content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const map = new Map<string, string>();
  const parsedArray = parseStringArray(raw);
  if (parsedArray && parsedArray.length === lines.length) {
    lines.forEach((line, i) => {
      const val = parsedArray[i]?.trim() ? parsedArray[i].trim() : line.text;
      map.set(line.id, val.replaceAll("—", ", "));
    });
    return map;
  }

  const fallbackLines = raw
    .split("\n")
    .map((l) => l.replace(/^\s*\d+\.\s*/, "").trim())
    .filter((l) => l && l !== "[" && l !== "]");
  if (fallbackLines.length === lines.length) {
    lines.forEach((line, i) => {
      const cleaned = fallbackLines[i]
        .replace(/,\s*$/, "")
        .replace(/^["']|["']$/g, "")
        .trim();
      map.set(line.id, (cleaned || line.text).replaceAll("—", ", "));
    });
    return map;
  }

  throw new SarvamError(
    `Sarvam Hinglish adaptation returned malformed output (expected ${lines.length} lines)`,
    502,
  );
}

/**
 * Parses a JSON array of strings, tolerating mixed single/double quotes that
 * LLMs occasionally emit inside JSON arrays (e.g. `["...", '...']`).
 */
function parseStringArray(raw: string): string[] | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
      return parsed;
    }
  } catch {
    // Fall through to tolerant scanner below
  }

  const trimmed = raw.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) return null;
  const inner = trimmed.slice(1, -1);
  const items: string[] = [];
  let i = 0;

  while (i < inner.length) {
    while (i < inner.length && /[\s,]/.test(inner[i])) i++;
    if (i >= inner.length) break;

    const quote = inner[i];
    if (quote !== '"' && quote !== "'") return null;
    i++;

    let value = "";
    let closed = false;
    while (i < inner.length) {
      const ch = inner[i];
      if (ch === "\\" && i + 1 < inner.length) {
        const next = inner[i + 1];
        if (next === "n") value += "\n";
        else if (next === "t") value += "\t";
        else value += next;
        i += 2;
        continue;
      }
      if (ch === quote) {
        i++;
        closed = true;
        break;
      }
      value += ch;
      i++;
    }
    if (!closed) return null;
    items.push(value);
  }

  return items.length > 0 ? items : null;
}

/**
 * Translates an ordered list of story segments into the target language:
 * - en-IN / hi-IN / mr-IN -> native Sarvam Mayura (mayura:v1)
 * - hinglish -> Sarvam 105B conversational Hinglish adaptation
 */
export async function translateSegments(params: {
  segments: Array<{ id: string; text: string }>;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
}): Promise<Array<{ id: string; text: string }>> {
  const { segments, sourceLanguage, targetLanguage } = params;
  if (sourceLanguage === targetLanguage || segments.length === 0) {
    return segments;
  }

  if (targetLanguage === "hinglish") {
    const out: Array<{ id: string; text: string }> = [];
    const chunkSize = 12;
    for (let i = 0; i < segments.length; i += chunkSize) {
      const batch = segments.slice(i, i + chunkSize);
      const adapted = await adaptBatchToHinglish(batch);
      for (const seg of batch) {
        out.push({ id: seg.id, text: adapted.get(seg.id) ?? seg.text });
      }
    }
    return out;
  }

  const srcSarvam = toSarvamLanguageCode(sourceLanguage);
  const dstSarvam = toSarvamLanguageCode(targetLanguage);

  // Run Mayura translations in bounded concurrent batches of 6
  const results: Array<{ id: string; text: string }> = new Array(segments.length);
  const concurrency = 6;
  for (let i = 0; i < segments.length; i += concurrency) {
    const slice = segments.slice(i, i + concurrency);
    const translated = await Promise.all(
      slice.map(async (seg) => ({
        id: seg.id,
        text: await translateWithMayura(seg.text, srcSarvam, dstSarvam),
      })),
    );
    for (let j = 0; j < translated.length; j++) {
      results[i + j] = translated[j];
    }
  }
  return results;
}
