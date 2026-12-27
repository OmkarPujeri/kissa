import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";
import { checkAndIncrementUsage, globalBreakerMessage, isLiveFeaturesEnabled } from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { translateSegments } from "@/lib/sarvam/translate";
import { LanguageCodeSchema, type LanguageCode } from "@/lib/schema";

export const maxDuration = 60;

const TranslateRequestSchema = z.object({
  storyId: z.uuid(),
  scope: z.enum(["story", "questions"]).default("story"),
  targetLanguage: LanguageCodeSchema,
});

interface StoryRow {
  id: string;
  language: LanguageCode;
}

interface SegmentRow {
  id: string;
  idx: number;
  text: string;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = TranslateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid storyId and targetLanguage." },
      { status: 400 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const [storyRes, segRes] = await Promise.all([
      supabase.from("stories").select("id, language").eq("id", parsed.data.storyId).maybeSingle(),
      parsed.data.scope === "questions"
        ? supabase
            .from("recall_questions")
            .select("id, idx:position, text:question")
            .eq("story_id", parsed.data.storyId)
            .order("position", { ascending: true })
        : supabase
            .from("segments")
            .select("id, idx, text")
            .eq("story_id", parsed.data.storyId)
            .order("idx", { ascending: true }),
    ]);

    if (storyRes.error) throw new Error(storyRes.error.message);
    if (!storyRes.data) {
      return NextResponse.json({ error: "Story not found." }, { status: 404 });
    }
    if (segRes.error) throw new Error(segRes.error.message);

    const story = storyRes.data as StoryRow;
    const segments = (segRes.data ?? []) as SegmentRow[];

    if (story.language === parsed.data.targetLanguage) {
      return NextResponse.json({
        targetLanguage: parsed.data.targetLanguage,
        segments: segments.map((s) => ({ id: s.id, text: s.text })),
        cacheHit: true,
      });
    }

    // Check DB translation cache first so repeat switches cost zero Sarvam credits
    // and keep working even when live features or daily breakers are paused.
    const cachedMap = new Map<string, string>();
    if (parsed.data.scope === "story") {
      try {
        const { data: cachedRows, error: cacheErr } = await supabase
          .from("segment_translations")
          .select("segment_id, text")
          .eq("story_id", story.id)
          .eq("language", parsed.data.targetLanguage);

        if (!cacheErr && Array.isArray(cachedRows)) {
          for (const row of cachedRows as Array<{ segment_id: string; text: string }>) {
            cachedMap.set(row.segment_id, row.text);
          }
        }
      } catch {
        // Gracefully continue if segment_translations table has not been created yet.
      }
    }
    if (segments.length > 0 && segments.every((s) => cachedMap.has(s.id))) {
      return NextResponse.json({
        targetLanguage: parsed.data.targetLanguage,
        segments: segments.map((s) => ({ id: s.id, text: cachedMap.get(s.id) ?? s.text })),
        cacheHit: true,
      });
    }

    if (!isLiveFeaturesEnabled()) {
      return NextResponse.json(
        {
          error: "Live language switching is paused right now. Original cached audio still plays normally.",
        },
        { status: 503 },
      );
    }

    const limit = await checkAndIncrementUsage(req, "translate");
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            limit.scope === "global"
              ? globalBreakerMessage("Live language switching")
              : `Daily limit of ${limit.limit} language switches reached. Try again tomorrow.`,
        },
        { status: limit.scope === "global" ? 503 : 429 },
      );
    }

    const missingSegments = segments.filter((s) => !cachedMap.has(s.id));
    const newlyTranslated = await translateSegments({
      segments: missingSegments.map((s) => ({ id: s.id, text: s.text })),
      sourceLanguage: story.language,
      targetLanguage: parsed.data.targetLanguage,
    });

    for (const item of newlyTranslated) {
      cachedMap.set(item.id, item.text);
    }

    // Persist newly translated segments in Supabase for future visitors.
    if (parsed.data.scope === "story" && newlyTranslated.length > 0) {
      try {
        await supabase.from("segment_translations").upsert(
          newlyTranslated.map((item) => ({
            story_id: story.id,
            segment_id: item.id,
            language: parsed.data.targetLanguage,
            text: item.text,
          })),
          { onConflict: "segment_id,language" },
        );
      } catch {
        // Non-fatal: still return translated text even if DB cache write fails.
      }
    }

    return NextResponse.json({
      targetLanguage: parsed.data.targetLanguage,
      segments: segments.map((s) => ({ id: s.id, text: cachedMap.get(s.id) ?? s.text })),
      cacheHit: false,
    });
  } catch (err) {
    if (err instanceof SarvamError && err.status === 402) {
      return NextResponse.json(
        { error: "Language switching is paused right now because API credits are finished." },
        { status: 402 },
      );
    }
    console.error("POST /api/translate-story failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not switch language right now. Please try again." },
      { status: 502 },
    );
  }
}
