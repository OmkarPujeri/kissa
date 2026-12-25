import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";
import { buildIngestMessages } from "@/lib/prompts";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { chatCompletion } from "@/lib/sarvam/llm";
import {
  ArchetypeSchema,
  CharacterSchema,
  LanguageCodeSchema,
  type Character,
  type CharacterColor,
  type LanguageCode,
} from "@/lib/schema";

export const maxDuration = 60;

const IngestRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(120, "Paste at least 120 characters so there is enough story to voice.")
    .max(4000, "Each part must stay under 4,000 characters."),
  title: z.string().trim().max(120).optional(),
  language: z.enum(["auto", "en-IN", "hi-IN", "mr-IN", "hinglish"]).default("en-IN"),
  knownCharacters: z.array(CharacterSchema).max(6).optional(),
});

const GeneratedScriptSchema = z.object({
  title: z.string().trim().min(1).max(120),
  language: LanguageCodeSchema,
  characters: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        name: z.string().trim().min(1).max(60),
        persona: z.string().trim().min(1).max(240),
        archetype: ArchetypeSchema.catch("warm_male"),
      }),
    )
    .min(1)
    .max(6),
  segments: z
    .array(
      z.object({
        speaker_id: z.string().trim().min(1),
        text: z.string().trim().min(1).max(600),
        pace: z.number().min(0.8).max(1.25).catch(1.0),
        pause_after_ms: z.number().int().min(200).max(1500).catch(420),
      }),
    )
    .min(2)
    .max(80),
  recall_questions: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        key_points: z.array(z.string().trim().min(1).max(200)).min(1).max(4),
      }),
    )
    .max(3)
    .default([]),
});

function splitChunks(text: string, maxLen = 1200): string[] {
  if (text.length <= maxLen) return [text];
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const para of paragraphs) {
    if (current && current.length + para.length + 2 > maxLen) {
      chunks.push(current);
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

function splitLongLine(text: string, limit = 260): string[] {
  const clean = text.replaceAll("—", ", ").trim();
  if (clean.length <= limit) return [clean];
  const parts: string[] = [];
  let remaining = clean;
  while (remaining.length > limit) {
    const windowText = remaining.slice(0, limit);
    const lastStop = Math.max(
      windowText.lastIndexOf(". "),
      windowText.lastIndexOf("। "),
      windowText.lastIndexOf("? "),
      windowText.lastIndexOf("! "),
      windowText.lastIndexOf(", "),
      windowText.lastIndexOf(" "),
    );
    const cut = lastStop > 80 ? lastStop + 1 : limit;
    parts.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) parts.push(remaining);
  return parts.filter(Boolean);
}

function sanitizeId(raw: string): string {
  const id = raw.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  return id || "narrator";
}

function parseScriptJson(raw: string): z.infer<typeof GeneratedScriptSchema> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  const candidate = cleaned.slice(start, end + 1);
  const attempts = [
    candidate,
    candidate.replace(/\]\}\s*\]\}$/, "]}"),
    candidate.replace(/\}\s*\]\}$/, "}]}"),
  ];
  for (const rawAttempt of attempts) {
    try {
      const json = JSON.parse(rawAttempt) as unknown;
      const result = GeneratedScriptSchema.safeParse(json);
      if (result.success) return result.data;
    } catch {
      // try next repair
    }
  }
  return null;
}

export async function POST(req: Request) {
  if (!isLiveFeaturesEnabled()) {
    return NextResponse.json(
      { error: "Creating new chapters is paused right now. Demo stories still play normally." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = IngestRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your chapter text." },
      { status: 400 },
    );
  }

  const limit = await checkAndIncrementUsage(req, "ingest");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          limit.scope === "global"
            ? globalBreakerMessage("Creating new audiobooks")
            : `You have reached the daily limit of ${limit.limit} created chapters. Try again tomorrow.`,
      },
      { status: limit.scope === "global" ? 503 : 429 },
    );
  }

  try {
    const chunks = splitChunks(parsed.data.text);
    const charMap = new Map<string, Character>();
    // Preserve the exact cast across multi-part books so every recurring speaker keeps their voice and color.
    if (parsed.data.knownCharacters && parsed.data.knownCharacters.length > 0) {
      for (const known of parsed.data.knownCharacters) {
        const id = sanitizeId(known.id);
        charMap.set(id, { ...known, id });
      }
    }
    const maxCastSize = charMap.size > 0 ? Math.max(6, charMap.size + 2) : 4;
    const rawSegments: Array<{
      speaker_id: string;
      text: string;
      pace: number;
      pause_after_ms: number;
    }> = [];
    let finalTitle = parsed.data.title || "Untitled chapter";
    let finalLang: LanguageCode = parsed.data.language === "auto" ? "en-IN" : parsed.data.language;
    let recallQuestions: Array<{ question: string; key_points: string[] }> = [];

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      const isLast = cIdx === chunks.length - 1;
      const messages = buildIngestMessages({
        text: chunks[cIdx],
        languageHint: parsed.data.language,
        titleHint: parsed.data.title,
        knownCharacters: Array.from(charMap.values()),
        includeRecall: isLast,
      });

      let script: z.infer<typeof GeneratedScriptSchema> | null = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await chatCompletion({
          model: "sarvam-105b-conversations",
          messages,
          maxTokens: 3500,
          temperature: 0.2,
        });
        script = parseScriptJson(res.content);
        if (script) break;
      }

      if (!script) {
        throw new Error(`Could not script chunk ${cIdx + 1}`);
      }

      if (cIdx === 0) {
        finalTitle = parsed.data.title?.trim() || script.title.replaceAll("—", ", ");
        finalLang = parsed.data.language === "auto" ? script.language : parsed.data.language;
      }

      const palette: CharacterColor[] = ["lion", "rabbit", "plum"];
      for (const ch of script.characters) {
        const id = sanitizeId(ch.id);
        if (charMap.has(id)) continue;
        if (charMap.size >= maxCastSize && id !== "narrator") continue;
        const nonNarratorCount = Array.from(charMap.values()).filter((x) => x.id !== "narrator").length;
        const color: CharacterColor = id === "narrator" ? "ink" : palette[nonNarratorCount % palette.length];
        charMap.set(id, {
          id,
          name: ch.name.replaceAll("—", ", "),
          persona: ch.persona.replaceAll("—", ", "),
          archetype: id === "narrator" ? (finalLang === "en-IN" ? "narrator_en" : "narrator_hi") : ch.archetype,
          color,
        });
      }

      if (!charMap.has("narrator")) {
        charMap.set("narrator", {
          id: "narrator",
          name: "Narrator",
          persona: "clear, warm storyteller",
          archetype: finalLang === "en-IN" ? "narrator_en" : "narrator_hi",
          color: "ink",
        });
      }

      for (const seg of script.segments) {
        const sid = sanitizeId(seg.speaker_id);
        const speakerId = charMap.has(sid) ? sid : "narrator";
        for (const piece of splitLongLine(seg.text, 260)) {
          rawSegments.push({
            speaker_id: speakerId,
            text: piece,
            pace: seg.pace,
            pause_after_ms: seg.pause_after_ms,
          });
        }
      }

      if (isLast && script.recall_questions.length > 0) {
        recallQuestions = script.recall_questions.slice(0, 2).map((q) => ({
          question: q.question.replaceAll("—", ", "),
          key_points: q.key_points.map((p) => p.replaceAll("—", ", ")),
        }));
      }
    }

    const characters = Array.from(charMap.values());
    const finalSegments = rawSegments.slice(0, 60);
    if (finalSegments.length === 0) {
      throw new Error("Generated script had no playable segments.");
    }

    const supabase = getSupabaseAdmin();
    const { data: storyRow, error: storyErr } = await supabase
      .from("stories")
      .insert({
        title: finalTitle,
        language: finalLang,
        is_demo: false,
        characters,
      })
      .select("id")
      .single();

    if (storyErr || !storyRow) throw new Error(storyErr?.message ?? "Failed to save story");
    const storyId = (storyRow as { id: string }).id;

    const { error: segErr } = await supabase.from("segments").insert(
      finalSegments.map((seg, idx) => ({
        story_id: storyId,
        idx,
        speaker_id: seg.speaker_id,
        text: seg.text,
        pace: seg.pace,
        pause_after_ms: seg.pause_after_ms,
        audio_url: null,
      })),
    );
    if (segErr) throw new Error(`Failed to save segments: ${segErr.message}`);

    if (recallQuestions.length > 0) {
      const { error: qErr } = await supabase.from("recall_questions").insert(
        recallQuestions.map((q, position) => ({
          story_id: storyId,
          position,
          question: q.question,
          key_points: q.key_points,
        })),
      );
      if (qErr) throw new Error(`Failed to save recall questions: ${qErr.message}`);
    }

    return NextResponse.json({
      storyId,
      title: finalTitle,
      language: finalLang,
      segmentCount: finalSegments.length,
      characterNames: characters.map((c) => c.name),
      characters,
    });
  } catch (err) {
    if (err instanceof SarvamError && err.status === 402) {
      return NextResponse.json(
        { error: "Creating new chapters is paused right now because API credits are finished." },
        { status: 402 },
      );
    }
    console.error("POST /api/ingest failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not turn that chapter into audio right now. Try a shorter passage or try again." },
      { status: 502 },
    );
  }
}
