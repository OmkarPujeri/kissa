import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";
import { toSarvamLanguageCode } from "@/lib/languages";
import { buildAskMessages, buildRecapMessages } from "@/lib/prompts";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { chatCompletion } from "@/lib/sarvam/llm";
import { transcribeAudio } from "@/lib/sarvam/stt";
import { synthesizeSpeech } from "@/lib/sarvam/tts";
import { LanguageCodeSchema, type Character, type LanguageCode } from "@/lib/schema";
import { isAllowedVoice, resolveVoice } from "@/lib/voices";

export const maxDuration = 60;

const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB safety cap (25s WebM/MP4 is typically < 500 KB)
const ALLOWED_AUDIO_PREFIXES = ["audio/", "video/mp4", "video/webm"];

const AskFieldsSchema = z.object({
  storyId: z.uuid(),
  index: z.coerce.number().int().min(0).max(200),
  mode: z.enum(["ask", "recap"]).optional(),
  characterId: z.string().min(1).max(60).optional(),
  text: z.string().trim().min(1).max(500).optional(),
  language: LanguageCodeSchema.optional(),
  speaker: z.string().min(1).max(64).optional(),
  pace: z.coerce.number().min(0.85).max(1.25).optional(),
});

interface StoryRow {
  id: string;
  language: LanguageCode;
  characters: Character[];
}

interface SegmentRow {
  idx: number;
  speaker_id: string;
  text: string;
}

export async function POST(req: Request) {
  const startedAt = Date.now();

  if (!isLiveFeaturesEnabled()) {
    return NextResponse.json(
      { error: "Live character questions are paused right now. Cached demo stories still play normally." },
      { status: 503 },
    );
  }

  let formData: FormData;

  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must be sent as form data." },
      { status: 400 },
    );
  }

  const rawText = formData.get("text");
  const rawLang = formData.get("language");
  const rawSpeaker = formData.get("speaker");
  const rawPace = formData.get("pace");
  const rawMode = formData.get("mode");
  const parsed = AskFieldsSchema.safeParse({
    storyId: formData.get("storyId"),
    index: formData.get("index"),
    mode: typeof rawMode === "string" && rawMode.trim().length > 0 ? rawMode : undefined,
    characterId: formData.get("characterId") || undefined,
    text: typeof rawText === "string" && rawText.trim().length > 0 ? rawText : undefined,
    language: typeof rawLang === "string" && rawLang.trim().length > 0 ? rawLang : undefined,
    speaker: typeof rawSpeaker === "string" && rawSpeaker.trim().length > 0 ? rawSpeaker : undefined,
    pace: typeof rawPace === "string" && rawPace.trim().length > 0 ? rawPace : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid storyId and line index." },
      { status: 400 },
    );
  }

  const isRecap = parsed.data.mode === "recap";
  const audioEntry = formData.get("audio");
  const audioFile = audioEntry instanceof Blob && audioEntry.size > 0 ? audioEntry : null;

  if (!isRecap && !audioFile && !parsed.data.text) {
    return NextResponse.json(
      { error: "Ask a question by holding the mic or typing it first." },
      { status: 400 },
    );
  }

  if (audioFile) {
    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Recording is too large. Keep questions under 25 seconds." },
        { status: 413 },
      );
    }
    const mime = (audioFile.type || "audio/webm").toLowerCase();
    if (!ALLOWED_AUDIO_PREFIXES.some((p) => mime.startsWith(p))) {
      return NextResponse.json(
        { error: "Unsupported audio format. Try recording again or type your question." },
        { status: 400 },
      );
    }
  }

  const limit = await checkAndIncrementUsage(req, "ask");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          limit.scope === "global"
            ? globalBreakerMessage("Live character questions")
            : `You have reached the daily limit of ${limit.limit} questions. Come back tomorrow to keep asking.`,
      },
      { status: limit.scope === "global" ? 503 : 429 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();

    // Load story metadata + ONLY segments 0..index from the DB.
    // Never trust story text sent from the browser (structural spoiler guard).
    const [storyRes, segRes] = await Promise.all([
      supabase
        .from("stories")
        .select("id, language, characters")
        .eq("id", parsed.data.storyId)
        .maybeSingle(),
      supabase
        .from("segments")
        .select("idx, speaker_id, text")
        .eq("story_id", parsed.data.storyId)
        .lte("idx", parsed.data.index)
        .order("idx", { ascending: true }),
    ]);

    if (storyRes.error) throw new Error(storyRes.error.message);
    if (!storyRes.data) {
      return NextResponse.json({ error: "Story not found." }, { status: 404 });
    }
    if (segRes.error) throw new Error(segRes.error.message);

    const story = storyRes.data as StoryRow;
    const segmentsUpToPause = (segRes.data ?? []) as SegmentRow[];
    if (segmentsUpToPause.length === 0) {
      return NextResponse.json({ error: "Story has no lines at that position." }, { status: 404 });
    }

    // Choose character: recap always uses narrator; otherwise explicit choice,
    // else most recent non-narrator speaker, else narrator.
    let character: Character | undefined;
    if (isRecap) {
      character =
        story.characters.find((c) => c.id === "narrator") ?? story.characters[0];
    } else if (parsed.data.characterId) {
      character = story.characters.find((c) => c.id === parsed.data.characterId);
    }
    if (!character) {
      for (let i = segmentsUpToPause.length - 1; i >= 0; i--) {
        const sid = segmentsUpToPause[i].speaker_id;
        if (sid !== "narrator") {
          character = story.characters.find((c) => c.id === sid);
          if (character) break;
        }
      }
    }
    if (!character) {
      character =
        story.characters.find((c) => c.id === "narrator") ?? story.characters[0];
    }

    // 1. Transcribe spoken question (never stored anywhere).
    let question = isRecap ? "Catch me up" : (parsed.data.text ?? "");
    let sttMs = 0;
    if (!isRecap && audioFile) {
      const tStt = Date.now();
      const ext = audioFile.type.includes("mp4") ? "mp4" : "webm";
      const stt = await transcribeAudio({
        file: audioFile,
        fileName: `question.${ext}`,
        languageCode: "unknown",
      });
      sttMs = Date.now() - tStt;
      question = stt.transcript.trim();
      if (!question) {
        return NextResponse.json(
          { error: "Could not hear a question. Hold the mic a little longer or type it instead." },
          { status: 422 },
        );
      }
    }

    // 2. Generate spoiler-safe reply or recap using ONLY lines 0..index,
    // replying in the listener's active language (if switched mid-chapter).
    const activeLanguage: LanguageCode = parsed.data.language ?? story.language;
    const tLlm = Date.now();
    const messages = isRecap
      ? buildRecapMessages({
          characters: story.characters,
          language: activeLanguage,
          segmentsUpToPause,
        })
      : buildAskMessages({
          character,
          characters: story.characters,
          language: activeLanguage,
          segmentsUpToPause,
          question,
        });

    const llm = await chatCompletion({
      model: "sarvam-105b-conversations",
      messages,
      maxTokens: 250,
      temperature: 0.7,
    });
    const llmMs = Date.now() - tLlm;
    const answer = llm.content.replaceAll("—", ", ").trim();

    // 3. Speak reply in the chosen character's persona voice (respecting Director overrides).
    const tTts = Date.now();
    const speaker =
      parsed.data.speaker && isAllowedVoice(parsed.data.speaker)
        ? parsed.data.speaker
        : resolveVoice(character, activeLanguage);
    const speech = await synthesizeSpeech({
      text: answer,
      languageCode: toSarvamLanguageCode(activeLanguage),
      speaker,
      pace: parsed.data.pace ?? 1.0,
    });
    const ttsMs = Date.now() - tTts;

    return NextResponse.json({
      question,
      answer,
      characterId: character.id,
      characterName: character.name,
      audioBase64: speech.audio.toString("base64"),
      mimeType: speech.mimeType,
      contextMaxIdx: segmentsUpToPause[segmentsUpToPause.length - 1].idx,
      timings: {
        sttMs,
        llmMs,
        ttsMs,
        totalMs: Date.now() - startedAt,
      },
    });
  } catch (err) {
    if (err instanceof SarvamError && err.status === 402) {
      return NextResponse.json(
        { error: "Live character replies are paused right now because API credits are finished." },
        { status: 402 },
      );
    }
    console.error("POST /api/ask failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "That did not go through. Try asking again in a moment." },
      { status: 502 },
    );
  }
}
