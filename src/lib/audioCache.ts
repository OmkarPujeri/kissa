import { createHash } from "node:crypto";
import { AUDIO_BUCKET, getSupabaseAdmin } from "./db";
import bundled from "../../data/performances.json";
import { synthesizeSpeech, type SynthesizeSpeechInput } from "./sarvam/tts";

export const DEFAULT_TTS_MODEL = "bulbul:v4-flash";

export type AudioCacheKeyInput = SynthesizeSpeechInput & { pace: number };
const bundledHashes = new Set<string>(bundled);

export function bundledAudioUrl(input: AudioCacheKeyInput) {
  const hash = computeAudioHash(input);
  return bundledHashes.has(hash) ? `/audio/${hash}.mp3` : null;
}

export function computeAudioHash({
  model = DEFAULT_TTS_MODEL,
  speaker,
  languageCode,
  pace,
  pitch,
  loudness,
  temperature,
  text,
}: AudioCacheKeyInput): string {
  // Leave legacy keys byte-for-byte intact, including prewarmed translations.
  const normalized = pitch === undefined && loudness === undefined && temperature === undefined
    ? [model, speaker, languageCode, pace.toFixed(2), text.trim()].join("|")
    : JSON.stringify(["directed-v1", model, speaker, languageCode, pace, pitch, loudness, temperature, text.trim()]);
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
  if (bundledHashes.has(hash)) return { audioUrl: `/audio/${hash}.mp3`, cacheHit: true, hash };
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
  return (await getCachedAudioIfExists(input)) ?? createCachedAudio(input);
}

// Use after the cache lookup and live-generation quota check have both run.
export async function createCachedAudio(input: AudioCacheKeyInput): Promise<GetOrCreateAudioResult> {
  const model = input.model ?? DEFAULT_TTS_MODEL;
  const hash = computeAudioHash({ ...input, model });
  const objectPath = `${hash}.mp3`;
  const publicUrl = getPublicAudioUrl(objectPath);

  const speech = await synthesizeSpeech({
    ...input,
    text: input.text.trim(),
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
