import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chatCompletion } from "../src/lib/sarvam/llm";
import { synthesizeSpeech } from "../src/lib/sarvam/tts";
import { transcribeAudio } from "../src/lib/sarvam/stt";

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // no .env.local; rely on whatever is already in the environment
  }

  if (!process.env.SARVAM_API_KEY) {
    console.error("SARVAM_API_KEY is not set in .env.local; cannot run live smoke test.");
    process.exit(1);
  }

  const startedAt = Date.now();

  let t = Date.now();
  const chat = await chatCompletion({
    model: "sarvam-105b-conversations",
    messages: [{ role: "user", content: "Reply with exactly: Kissa is ready." }],
    maxTokens: 200,
  });
  console.log(`LLM: ${Date.now() - t}ms; ${chat.content}`);

  t = Date.now();
  const speech = await synthesizeSpeech({
    text: "किस्सा शुरू होता है। एक जंगल में एक शेर रहता था।",
    languageCode: "hi-IN",
    speaker: "anand_hi_documentary",
    pace: 1.0,
  });
  const audioPath = ".smoke/tts.mp3";
  await mkdir(dirname(audioPath), { recursive: true });
  await writeFile(audioPath, speech.audio);
  console.log(`TTS: ${Date.now() - t}ms; ${speech.audio.length} bytes`);
  console.log(`saved: ${audioPath}`);

  t = Date.now();
  const buf = await readFile(audioPath);
  const file = typeof File !== "undefined"
    ? new File([buf], "tts.mp3", { type: "audio/mpeg" })
    : new Blob([buf], { type: "audio/mpeg" });
  const stt = await transcribeAudio({ file });
  console.log(`STT: ${Date.now() - t}ms; transcript: ${stt.transcript} (lang ${stt.languageCode})`);

  console.log(`DONE in ${Date.now() - startedAt}ms`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
