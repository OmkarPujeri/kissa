import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";
import { toSarvamLanguageCode } from "@/lib/languages";
import { buildRecallMessages } from "@/lib/prompts";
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

const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
const ALLOWED_AUDIO_PREFIXES = ["audio/", "video/mp4", "video/webm"];

const RecallFieldsSchema = z.object({
  questionId: z.uuid(),
  speaker: z.string().max(64).refine(isAllowedVoice).optional(),
  language: LanguageCodeSchema.optional(),
  text: z.string().trim().min(1).max(1000).optional(),
});

const GradeResultSchema = z.object({
  remembered: z.array(z.string().trim().min(1).max(240)).max(6),
  missed: z.array(z.string().trim().min(1).max(240)).max(6),
  reply: z.string().trim().min(1).max(500),
});

interface QuestionRow {
  id: string;
  story_id: string;
  question: string;
  key_points: string[];
}

interface StoryRow {
  id: string;
  title: string;
  language: LanguageCode;
  characters: Character[];
}

function parseGradeJson(raw: string): z.infer<typeof GradeResultSchema> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
    const result = GradeResultSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const startedAt = Date.now();

  if (!isLiveFeaturesEnabled()) {
    return NextResponse.json(
      { error: "Live recall checks are paused right now. Cached demo stories still play normally." },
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
  const parsed = RecallFieldsSchema.safeParse({
    questionId: formData.get("questionId"),
    speaker: formData.get("speaker") ?? undefined,
    language: formData.get("language") ?? undefined,
    text: typeof rawText === "string" && rawText.trim().length > 0 ? rawText : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid questionId." },
      { status: 400 },
    );
  }

  const audioEntry = formData.get("audio");
  const audioFile = audioEntry instanceof Blob && audioEntry.size > 0 ? audioEntry : null;

  if (!audioFile && !parsed.data.text) {
    return NextResponse.json(
      { error: "Speak your answer or type it before sending." },
      { status: 400 },
    );
  }

  if (audioFile) {
    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Recording is too large. Keep each answer under 25 seconds." },
        { status: 413 },
      );
    }
    const mime = (audioFile.type || "audio/webm").toLowerCase();
    if (!ALLOWED_AUDIO_PREFIXES.some((p) => mime.startsWith(p))) {
      return NextResponse.json(
        { error: "Unsupported audio format. Try recording again or type your answer." },
        { status: 400 },
      );
    }
  }

  const limit = await checkAndIncrementUsage(req, "recall");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          limit.scope === "global"
            ? globalBreakerMessage("Live recall checks")
            : `You have reached the daily limit of ${limit.limit} recall checks. Come back tomorrow.`,
      },
      { status: limit.scope === "global" ? 503 : 429 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();

    // Load question + rubric key_points strictly server-side.
    const { data: qData, error: qErr } = await supabase
      .from("recall_questions")
      .select("id, story_id, question, key_points")
      .eq("id", parsed.data.questionId)
      .maybeSingle();

    if (qErr) throw new Error(qErr.message);
    if (!qData) {
      return NextResponse.json({ error: "Recall question not found." }, { status: 404 });
    }

    const q = qData as QuestionRow;
    const { data: storyData, error: storyErr } = await supabase
      .from("stories")
      .select("id, title, language, characters")
      .eq("id", q.story_id)
      .maybeSingle();

    if (storyErr) throw new Error(storyErr.message);
    if (!storyData) {
      return NextResponse.json({ error: "Parent story not found." }, { status: 404 });
    }

    const story = storyData as StoryRow;
    const language = parsed.data.language ?? story.language;

    // 1. Transcribe spoken answer (never stored).
    let answerText = parsed.data.text ?? "";
    let sttMs = 0;
    if (audioFile) {
      const tStt = Date.now();
      const ext = audioFile.type.includes("mp4") ? "mp4" : "webm";
      const stt = await transcribeAudio({
        file: audioFile,
        fileName: `recall.${ext}`,
        languageCode: "unknown",
      });
      sttMs = Date.now() - tStt;
      answerText = stt.transcript.trim();
      if (!answerText) {
        return NextResponse.json(
          { error: "Could not hear an answer. Try speaking a little closer or type it instead." },
          { status: 422 },
        );
      }
    }

    // 2. Grade with sarvam-105b-conversations (no runaway reasoning tokens on Hindi Devanagari).
    const tLlm = Date.now();
    const messages = buildRecallMessages({
      storyTitle: story.title,
      language,
      question: q.question,
      keyPoints: Array.isArray(q.key_points) ? q.key_points : [],
      userAnswer: answerText,
    });

    let graded: z.infer<typeof GradeResultSchema> | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await chatCompletion({
        model: "sarvam-105b-conversations",
        messages,
        maxTokens: 600,
        temperature: 0.1,
      });
      graded = parseGradeJson(res.content);
      if (graded) break;
    }
    const llmMs = Date.now() - tLlm;

    if (!graded) {
      throw new Error("Recall grader returned invalid JSON twice");
    }

    const cleanReply = graded.reply.replaceAll("—", ", ").trim();
    const cleanRemembered = graded.remembered.map((s) => s.replaceAll("—", ", ").trim());
    const cleanMissed = graded.missed.map((s) => s.replaceAll("—", ", ").trim());

    // 3. Speak the gentle feedback in the narrator's voice.
    const tTts = Date.now();
    const narrator =
      story.characters.find((c) => c.id === "narrator") ?? story.characters[0];
    const speaker = parsed.data.speaker ?? resolveVoice(narrator, language);
    const speech = await synthesizeSpeech({
      text: cleanReply,
      languageCode: toSarvamLanguageCode(language),
      speaker,
      pace: 1.0,
    });
    const ttsMs = Date.now() - tTts;

    return NextResponse.json({
      answerText,
      remembered: cleanRemembered,
      missed: cleanMissed,
      reply: cleanReply,
      audioBase64: speech.audio.toString("base64"),
      mimeType: speech.mimeType,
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
        { error: "Recall grading is paused right now because API credits are finished." },
        { status: 402 },
      );
    }
    console.error("POST /api/recall failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not check your answer right now. Please try again." },
      { status: 502 },
    );
  }
}
