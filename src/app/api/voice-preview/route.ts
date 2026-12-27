import { NextResponse } from "next/server";
import { z } from "zod";
import { createCachedAudio, getCachedAudioIfExists } from "@/lib/audioCache";
import { speechInput } from "@/lib/performance";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { DeliverySchema, LanguageCodeSchema } from "@/lib/schema";
import { isAllowedVoice } from "@/lib/voices";

export const maxDuration = 60;

// Strictly scoped to a single short line (<= 180 chars) so auditioning never regenerates a chapter.
const PreviewRequestSchema = z.object({
  text: z.string().trim().min(1).max(180),
  language: LanguageCodeSchema,
  delivery: DeliverySchema.optional(),
  speaker: z.string().min(1).max(64),
  pace: z.number().min(0.8).max(1.25).default(1.0),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = PreviewRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a short line (up to 180 chars), valid language, voice, and pace (0.8x to 1.25x)." },
      { status: 400 },
    );
  }

  if (!isAllowedVoice(parsed.data.speaker)) {
    return NextResponse.json({ error: "Selected voice is not in the supported catalog." }, { status: 400 });
  }

  try {
    const { text, language, speaker, pace, delivery } = parsed.data;
    const input = speechInput(text, language, speaker, pace, delivery);
    const cached = await getCachedAudioIfExists(input);
    if (cached) return NextResponse.json({ audioUrl: cached.audioUrl, cacheHit: true });

    if (!isLiveFeaturesEnabled()) {
      return NextResponse.json(
        { error: "Live voice previews are paused right now." },
        { status: 503 },
      );
    }

    const limit = await checkAndIncrementUsage(req, "preview");
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            limit.scope === "global"
              ? globalBreakerMessage("Live voice previews")
              : `Daily limit of ${limit.limit} voice previews reached. Try again tomorrow.`,
        },
        { status: limit.scope === "global" ? 503 : 429 },
      );
    }

    const result = await createCachedAudio(input);

    return NextResponse.json({
      audioUrl: result.audioUrl,
      cacheHit: result.cacheHit,
    });
  } catch (err) {
    if (err instanceof SarvamError && err.status === 402) {
      return NextResponse.json(
        { error: "Voice preview is paused right now because API credits are finished." },
        { status: 402 },
      );
    }
    console.error("POST /api/voice-preview failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not synthesize that voice preview. Try again." },
      { status: 502 },
    );
  }
}
