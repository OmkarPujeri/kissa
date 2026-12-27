import { sarvamFetch, sarvamHeaders, SarvamError } from "./client";
import type { SarvamLanguageCode } from "@/lib/schema";

const MAX_CHARS = 2500;

export interface SynthesizeSpeechInput {
  text: string;
  languageCode: SarvamLanguageCode;
  speaker: string;
  pace?: number;
  pitch?: number;
  loudness?: number;
  temperature?: number;
  model?: string;
}

export interface SynthesizeSpeechResult {
  audio: Buffer;
  mimeType: "audio/mpeg";
  requestId: string | undefined;
}

export async function synthesizeSpeech({
  text,
  languageCode,
  speaker,
  pace = 1.0,
  pitch,
  loudness,
  temperature,
  model = "bulbul:v4-flash",
}: SynthesizeSpeechInput): Promise<SynthesizeSpeechResult> {
  if (text.length > MAX_CHARS) {
    throw new Error(`TTS text is ${text.length} characters; the limit is ${MAX_CHARS}. Split it into smaller segments.`);
  }

  const res = await sarvamFetch("/text-to-speech", {
    method: "POST",
    headers: sarvamHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      text,
      language_code: languageCode,
      model,
      speaker,
      pace,
      pitch,
      loudness,
      temperature,
      output_audio_codec: "mp3",
    }),
  });

  const data = (await res.json()) as { request_id?: string; audios?: string[] };
  const audio = data.audios?.[0];
  if (!audio) throw new SarvamError("Sarvam TTS returned no audio", res.status, undefined, data.request_id);

  return { audio: Buffer.from(audio, "base64"), mimeType: "audio/mpeg", requestId: data.request_id };
}
