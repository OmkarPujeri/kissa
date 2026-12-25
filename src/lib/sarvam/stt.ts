import { sarvamFetch, sarvamHeaders } from "./client";

export interface TranscribeAudioInput {
  file: Blob;
  fileName?: string;
  languageCode?: string;
}

export interface TranscribeAudioResult {
  transcript: string;
  languageCode: string;
  requestId: string | undefined;
}

export async function transcribeAudio({
  file,
  fileName = "audio.webm",
  languageCode = "unknown",
}: TranscribeAudioInput): Promise<TranscribeAudioResult> {
  // Sarvam STT rejects MIME type parameters like ";codecs=opus" (HTTP 400).
  const baseMime = (file.type || "").split(";")[0].trim().toLowerCase();
  const normalizedFile =
    baseMime && baseMime !== file.type
      ? new Blob([file], { type: baseMime })
      : file;

  const form = new FormData();
  form.append("file", normalizedFile, fileName);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", languageCode);

  // No Content-Type header: fetch sets multipart/form-data with the boundary itself.
  const res = await sarvamFetch("/speech-to-text", {
    method: "POST",
    headers: sarvamHeaders(),
    body: form,
  });

  const data = (await res.json()) as {
    transcript?: string;
    language_code?: string;
    request_id?: string;
  };
  return {
    transcript: data.transcript ?? "",
    languageCode: data.language_code ?? languageCode,
    requestId: data.request_id,
  };
}
