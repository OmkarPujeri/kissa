import { createHash } from "node:crypto";
import { AUDIO_BUCKET, getSupabaseAdmin } from "./db";
import { synthesizeSpeech } from "./sarvam/tts";
import type { SarvamLanguageCode } from "./schema";

export const DEFAULT_TTS_MODEL = "bulbul:v4-flash";

export interface AudioCacheKeyInput {
  model?: string;
  speaker: string;
  languageCode: SarvamLanguageCode;
  pace: number;
  text: string;
}

export function computeAudioHash({
  model = DEFAULT_TTS_MODEL,
  speaker,
  languageCode,
  pace,
  text,
}: AudioCacheKeyInput): string {
  const normalized = [model, speaker, languageCode, pace.toFixed(2), text.trim()].join("|");
  return createHash("sha256").update(normalized, "utf8").digest("hex");
}

export function getPublicAudioUrl(objectPath: string): string {
  const supabase = getSupabaseAdmin();
  const { data } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}

async function objectExists(publicUrl: string): Promise<boolean> {
  try {
    const res = await fetch(publicUrl, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

export interface GetOrCreateAudioResult {
  audioUrl: string;
  cacheHit: boolean;
  hash: string;
  bytes?: number;
}

export async function getCachedAudioIfExists(
  input: AudioCacheKeyInput,
): Promise<GetOrCreateAudioResult | null> {
  const model = input.model ?? DEFAULT_TTS_MODEL;
  const hash = computeAudioHash({ ...input, model });
  const objectPath = `${hash}.mp3`;
  const publicUrl = getPublicAudioUrl(objectPath);

  if (await objectExists(publicUrl)) {
    return { audioUrl: publicUrl, cacheHit: true, hash };
  }
  return null;
}

export async function getOrCreateCachedAudio(
  input: AudioCacheKeyInput,
): Promise<GetOrCreateAudioResult> {
  const cached = await getCachedAudioIfExists(input);
  if (cached) return cached;

  const model = input.model ?? DEFAULT_TTS_MODEL;
  const hash = computeAudioHash({ ...input, model });
  const objectPath = `${hash}.mp3`;
  const publicUrl = getPublicAudioUrl(objectPath);

  const speech = await synthesizeSpeech({
    text: input.text.trim(),
    languageCode: input.languageCode,
    speaker: input.speaker,
    pace: input.pace,
    model,
  });

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage
    .from(AUDIO_BUCKET)
    .upload(objectPath, speech.audio, {
      contentType: speech.mimeType,
      cacheControl: "31536000",
      upsert: true,
    });

  if (error) {
    throw new Error(`Failed to upload cached audio ${objectPath}: ${error.message}`);
  }

  return {
    audioUrl: publicUrl,
    cacheHit: false,
    hash,
    bytes: speech.audio.length,
  };
}
