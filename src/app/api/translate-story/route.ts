import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { translateSegments } from "@/lib/sarvam/translate";
import { LanguageCodeSchema, type LanguageCode } from "@/lib/schema";

const TranslateRequestSchema = z.object({
  storyId: z.uuid(),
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
  if (!isLiveFeaturesEnabled()) {
    return NextResponse.json(
      { error: "Live language switching is paused right now. Original cached audio still plays normally." },
      { status: 503 },
    );
  }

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
      supabase
        .from("stories")
        .select("id, language")
        .eq("id", parsed.data.storyId)
        .maybeSingle(),
      supabase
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
      });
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

    const translated = await translateSegments({
      segments: segments.map((s) => ({ id: s.id, text: s.text })),
      sourceLanguage: story.language,
      targetLanguage: parsed.data.targetLanguage,
    });

    return NextResponse.json({
      targetLanguage: parsed.data.targetLanguage,
      segments: translated,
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
