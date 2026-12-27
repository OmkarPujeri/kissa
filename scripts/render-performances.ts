import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { computeAudioHash, type AudioCacheKeyInput } from "../src/lib/audioCache";
import { directedCharacters, scores } from "../src/lib/demoDirection";
import { LANGUAGES } from "../src/lib/languages";
import { speechInput } from "../src/lib/performance";
import { PREVIEW_BY_LANGUAGE } from "../src/lib/preview";
import { synthesizeSpeech } from "../src/lib/sarvam/tts";
import { DemoStorySchema } from "../src/lib/schema";
import { castVoices } from "../src/lib/voices";

async function main() {
  const render = process.argv.includes("--render");
  const takes = new Map<string, AudioCacheKeyInput>();
  const hashes: string[] = [];
  for (const slug of ["alice-wonderland", "idgah", "pride-and-prejudice"]) {
    const score = scores[slug];
    const book = DemoStorySchema.parse(JSON.parse(await readFile(`data/demos/${slug}.json`, "utf8")));
    const cast = directedCharacters(book.characters, slug);
    const speakers = castVoices(cast, book.language, true);
    if (book.segments.length !== score.lines.length) throw Error(`Check direction for ${slug}`);
    for (const seg of book.segments) {
      const take = speechInput(seg.text, book.language, speakers[seg.speaker_id], seg.pace, score.lines[seg.idx]);
      const hash = computeAudioHash(take);
      hashes.push(hash);
      const file = `public/audio/${hash}.mp3`;
      if (!existsSync(file)) takes.set(file, take);
    }
    if (slug !== "alice-wonderland") continue;
    for (const { code } of LANGUAGES) {
      const voices = castVoices(cast, code, true);
      for (const line of PREVIEW_BY_LANGUAGE[code].lines) {
        const mood = line.speaker === "alice" ? "curious" : line.speaker === "rabbit" ? "urgent" : "playful";
        takes.set(`public${line.audioUrl}`, speechInput(line.text, code, voices[line.speaker], 1, mood));
      }
    }
  }
  console.log(`${takes.size} requests, ${[...takes.values()].reduce((n, t) => n + t.text.length, 0)} characters`);
  if (!render) return;
  await mkdir("public/audio", { recursive: true });
  for (const [file, take] of takes) {
    const { audio } = await synthesizeSpeech(take);
    if (audio.length < 1024) throw Error(`Short recording for ${file}`);
    await writeFile(file, audio);
    console.log(take.speaker, audio.length, file.slice(0, 28));
  }
  await writeFile("data/performances.json", JSON.stringify(hashes, null, 2) + "\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
