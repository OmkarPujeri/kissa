import { NextResponse } from "next/server";
import { z } from "zod";
import { createCachedAudio, getCachedAudioIfExists } from "@/lib/audioCache";
import { getSupabaseAdmin } from "@/lib/db";
import { getCatalogEntry } from "@/lib/catalog";
import { directedCharacters } from "@/lib/demoDirection";
import { speechInput } from "@/lib/performance";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { DeliverySchema, LanguageCodeSchema, type Character, type LanguageCode } from "@/lib/schema";
import { castVoices, isAllowedVoice } from "@/lib/voices";

export const maxDuration = 60;

const TtsRequestSchema = z.object({
  segmentId: z.uuid(),
  language: LanguageCodeSchema.optional(),
  delivery: DeliverySchema.optional(),
  text: z.string().trim().min(1).max(600).optional(),
  speaker: z.string().min(1).max(64).optional(),
  pace: z.number().min(0.85).max(1.25).optional(),
});

interface SegmentRow {
  id: string;
  story_id: string;
  speaker_id: string;
  text: string;
  pace: number;
  audio_url: string | null;
}

interface StoryRow {
  id: string;
  language: LanguageCode;
  characters: Character[];
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide a valid segmentId." }, { status: 400 });
  }

  if (parsed.data.speaker && !isAllowedVoice(parsed.data.speaker)) {
    return NextResponse.json({ error: "Selected voice is not supported." }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: segData, error: segErr } = await supabase
      .from("segments")
      .select("id, story_id, speaker_id, text, pace, audio_url")
      .eq("id", parsed.data.segmentId)
      .maybeSingle();

    if (segErr) throw new Error(segErr.message);
    if (!segData) {
      return NextResponse.json({ error: "Segment not found." }, { status: 404 });
    }

    const segment = segData as SegmentRow;
    const hasOverride = Boolean(
      parsed.data.language || parsed.data.text || parsed.data.speaker || parsed.data.delivery || parsed.data.pace !== undefined,
    );

    if (!hasOverride && segment.audio_url) {
      return NextResponse.json({ audioUrl: segment.audio_url, cacheHit: true });
    }

    const { data: storyData, error: storyErr } = await supabase
      .from("stories")
      .select("id, language, characters")
      .eq("id", segment.story_id)
      .maybeSingle();

    if (storyErr) throw new Error(storyErr.message);
    if (!storyData) {
      return NextResponse.json({ error: "Parent story not found." }, { status: 404 });
    }

    const story = storyData as StoryRow;
    const effectiveLanguage: LanguageCode = parsed.data.language ?? story.language;
    const isOriginalLanguage = effectiveLanguage === story.language;

    // If no actual changes vs. stored segment, return cached segment audio_url immediately.
    const isDefault =
      isOriginalLanguage &&
      !parsed.data.delivery &&
      !parsed.data.text &&
      !parsed.data.speaker &&
      parsed.data.pace === undefined;
    if (isDefault && segment.audio_url) {
      return NextResponse.json({ audioUrl: segment.audio_url, cacheHit: true });
    }

    const slug = getCatalogEntry(story.id)?.slug;
    const cast = castVoices(
      directedCharacters(story.characters, slug),
      effectiveLanguage,
      Boolean(parsed.data.delivery),
      isOriginalLanguage ? slug : undefined,
    );
    const speaker = parsed.data.speaker ?? cast[segment.speaker_id] ?? cast.narrator ?? Object.values(cast)[0];
    const cacheInput = speechInput(
      parsed.data.text ?? segment.text, effectiveLanguage, speaker,
      parsed.data.pace ?? segment.pace, parsed.data.delivery,
    );

    // Always serve pre-cached audio for free before checking the uncached TTS circuit breaker
    const existingAudio = await getCachedAudioIfExists(cacheInput);
    if (existingAudio) {
      if (isDefault && !segment.audio_url) {
        await supabase
          .from("segments")
          .update({ audio_url: existingAudio.audioUrl })
          .eq("id", segment.id);
      }
      return NextResponse.json({
        audioUrl: existingAudio.audioUrl,
        cacheHit: true,
      });
    }

    if (!isLiveFeaturesEnabled()) {
      return NextResponse.json(
        { error: "Live audio generation is paused right now. Pre-cached demo lines still play normally." },
        { status: 503 },
      );
    }

    const limit = await checkAndIncrementUsage(req, "tts");
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            limit.scope === "global"
              ? globalBreakerMessage("Live audio generation")
              : "You have reached your daily live audio limit. Pre-cached library books still play normally.",
        },
        { status: limit.scope === "global" ? 503 : 429 },
      );
    }

    const result = await createCachedAudio(cacheInput);

    if (isDefault) {
      await supabase
        .from("segments")
        .update({ audio_url: result.audioUrl })
        .eq("id", segment.id);
    }

    return NextResponse.json({
      audioUrl: result.audioUrl,
      cacheHit: result.cacheHit,
    });
  } catch (err) {
    console.error("POST /api/tts failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not load audio for this line. Check your connection and try again." },
      { status: 502 },
    );
  }
}
