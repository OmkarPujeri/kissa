import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateCachedAudio } from "@/lib/audioCache";
import { getSupabaseAdmin } from "@/lib/db";
import { toSarvamLanguageCode } from "@/lib/languages";
import { isLiveFeaturesEnabled } from "@/lib/rateLimit";
import type { Character, LanguageCode } from "@/lib/schema";
import { resolveVoice } from "@/lib/voices";

const TtsRequestSchema = z.object({
  segmentId: z.uuid(),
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
    if (segment.audio_url) {
      return NextResponse.json({ audioUrl: segment.audio_url, cacheHit: true });
    }

    if (!isLiveFeaturesEnabled()) {
      return NextResponse.json(
        { error: "Live audio generation is paused right now. Pre-cached demo lines still play normally." },
        { status: 503 },
      );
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
    const character =
      story.characters.find((c) => c.id === segment.speaker_id) ??
      story.characters.find((c) => c.id === "narrator") ??
      story.characters[0];

    const speaker = resolveVoice(character, story.language);
    const result = await getOrCreateCachedAudio({
      speaker,
      languageCode: toSarvamLanguageCode(story.language),
      pace: segment.pace,
      text: segment.text,
    });

    await supabase
      .from("segments")
      .update({ audio_url: result.audioUrl })
      .eq("id", segment.id);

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
