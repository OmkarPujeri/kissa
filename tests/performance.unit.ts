import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { POST as ingest } from "@/app/api/ingest/route";
import { POST as play } from "@/app/api/tts/route";
import { bundledAudioUrl, computeAudioHash } from "@/lib/audioCache";
import { directedCharacters, scores } from "@/lib/demoDirection";
import { separateNarration, splitPassage } from "@/lib/dialogue";
import { LANGUAGES } from "@/lib/languages";
import { DELIVERIES, lineGap, speechInput, type RecordedCharacter } from "@/lib/performance";
import { PREVIEW_BY_LANGUAGE } from "@/lib/preview";
import { DemoStorySchema, type Character } from "@/lib/schema";
import { getStoryById } from "@/lib/stories";
import { castVoices, VOICE_CATALOG } from "@/lib/voices";
import manifest from "../data/performances.json";

const mom: Character = {
  id: "mom", name: "माँ", persona: "Patient", archetype: "calm_female", role: "gentle_woman",
};
const line = { speaker_id: "mom", delivery: "tender", pace: 0.97, pause_after_ms: 400 } as const;

test("separate matching reporting clauses without changing the character's direction", () => {
  const hindi = "माँ ने पूछा, “तुम आ गई?”";
  const [intro, question] = separateNarration(hindi, { ...line, text: "माँ ने पूछा, तुम आ गई?" });
  assert.equal(intro.speaker_id, "narrator");
  assert.equal(intro.text, "माँ ने पूछा,");
  assert.deepEqual(question, { ...line, text: "तुम आ गई?" });

  const text = '"You came?" she asked.';
  const [spoken, tag] = separateNarration(text, { ...line, text });
  assert.equal(spoken.text, "You came?");
  assert.equal(tag.speaker_id, "narrator");
  assert.equal(tag.text, "she asked.");
  assert.equal(tag.pause_after_ms, 400);
  for (const unmatched of ["वह बोली, तुम आ गई?", "She said you came?", "तुम आ गई? तुम आ गई?"]) {
    const original = { ...line, text: unmatched };
    assert.deepEqual(separateNarration(hindi, original), [original]);
  }
});

test("the speaker keeps both halves of an interrupted quote, including contractions", () => {
  for (const [source, text, phrases] of [
    ["“I know,” she said, “but it still hurts.”", "I know, she said, but it still hurts.",
      ["I know,", "she said,", "but it still hurts."]],
    ["‘Don’t worry,’ she said, ‘I’ll be there.’", "‘Don’t worry,’ she said, ‘I’ll be there.’",
      ["Don’t worry,", "she said,", "I’ll be there."]],
    ["“बेटा,” माँ ने कहा, “डरना नहीं।”", "बेटा, माँ ने कहा, डरना नहीं।",
      ["बेटा,", "माँ ने कहा,", "डरना नहीं।"]],
  ] as const) {
    const parts = separateNarration(source, { ...line, text });
    assert.deepEqual(parts.map((p) => p.text), phrases);
    assert.deepEqual(parts.map((p) => p.speaker_id), ["mom", "narrator", "mom"]);
    assert.deepEqual(parts.map((p) => p.delivery), ["tender", "natural", "tender"]);
    assert.deepEqual(parts.map((p) => p.pause_after_ms), [130, 130, 400]);
  }
  const incomplete = { ...line, text: "She said, I am" };
  assert.deepEqual(separateNarration("She said, “I am here.”", incomplete), [incomplete]);
});

test("long paragraphs keep their words, punctuation and boundaries across requests", () => {
  const passage = "अम्माँ ने मुस्कुराकर पूछा, “तुम आ गई?” ".repeat(94).trim();
  for (const limit of [260, 1200]) {
    const chunks = splitPassage(passage, limit);
    assert.ok(chunks.length > 1);
    assert.ok(chunks.every((chunk) => chunk.length <= limit && chunk.endsWith("?”")));
    assert.equal(chunks.join(" "), passage);
  }
});

test("readings use separate cache keys, leave spoken words intact and respect silent gaps", () => {
  const original = speechInput("You came?", "en-IN", "ishita_en_stories", 1);
  const legacy = "bulbul:v4-flash|ishita_en_stories|en-IN|1.00|You came?";
  assert.equal(computeAudioHash(original), createHash("sha256").update(legacy).digest("hex"));
  const hashes = new Set([computeAudioHash(original)]);
  for (const delivery of DELIVERIES) {
    const input = speechInput(original.text, "en-IN", original.speaker, 1, delivery);
    assert.equal(input.text, original.text);
    assert.equal(input.speaker, original.speaker);
    assert.ok(!("delivery" in input));
    hashes.add(computeAudioHash(input));
    assert.equal(lineGap(0, delivery), 0);
  }
  assert.equal(hashes.size, DELIVERIES.length + 1);
  assert.ok(lineGap(400, "tender") > lineGap(400, "urgent"));
  assert.equal(lineGap(400), 400);
});

test("recurring characters keep their actors when similar roles join the cast", () => {
  const cast: Character[] = [
    { ...mom, id: "narrator", role: "storyteller" }, mom,
    { ...mom, id: "aunt" }, { ...mom, id: "neighbour" },
    { ...mom, id: "brother", role: "lively_man" }, { ...mom, id: "dad", role: "lively_man" },
  ];
  for (const { code } of LANGUAGES) {
    const first = castVoices(cast.slice(0, 3), code, true);
    const next = castVoices(cast, code, true);
    for (const [id, voice] of Object.entries(first)) assert.equal(next[id], voice);
    assert.equal(new Set(Object.values(next).map((v) => v.split("_")[0])).size, cast.length, code);
    for (const speaker of Object.values(next)) {
      assert.ok(VOICE_CATALOG[code].some((opt) => opt.id === speaker), speaker);
    }
  }
});

test("each demo has a complete score and all bundled recordings match the current settings", () => {
  const files = readdirSync("data/demos").filter((file) => file.endsWith(".json"));
  assert.equal(files.length, Object.keys(scores).length);
  const expected: string[] = [];
  for (const file of files) {
    const book = DemoStorySchema.parse(JSON.parse(readFileSync("data/demos/" + file, "utf8")));
    const score = scores[book.slug];
    assert.equal(score.lines.length, book.segments.length, book.slug);
    assert.deepEqual(Object.keys(score.roles).sort(), book.characters.map((c) => c.id).sort());
    const characters = directedCharacters(book.characters, book.slug);
    for (const { code } of LANGUAGES) {
      const cast = castVoices(characters, code, true);
      for (const speaker of Object.values(cast)) {
        assert.ok(VOICE_CATALOG[code].some((opt) => opt.id === speaker), speaker);
      }
    }
    if (!["alice-wonderland", "idgah", "pride-and-prejudice"].includes(book.slug)) continue;
    const cast = castVoices(characters, book.language, true);
    for (const seg of book.segments) {
      const input = speechInput(seg.text, book.language, cast[seg.speaker_id], seg.pace, score.lines[seg.idx]);
      expected.push(computeAudioHash(input));
      const url = bundledAudioUrl(input);
      assert.ok(url, book.slug + " line " + seg.idx);
      assert.ok(statSync("public" + url).size > 1024);
    }
  }
  assert.deepEqual(expected.sort(), [...manifest].sort());
  for (const { code } of LANGUAGES) {
    for (const clip of PREVIEW_BY_LANGUAGE[code].lines) assert.ok(statSync("public" + clip.audioUrl).size > 1024);
  }
});

test("chapter creation through playback keeps context, delivery and original audio separate", async (t) => {
  const storyId = "10000000-0000-4000-8000-000000000001";
  const env = { SUPABASE_URL: "https://mock.invalid", SUPABASE_SERVICE_ROLE_KEY: "test", SARVAM_API_KEY: "test", LIVE_FEATURES: "on" };
  const saved = { ...process.env };
  Object.assign(process.env, env);
  t.after(() => {
    for (const key of Object.keys(env)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });
  let storedStory: { characters: RecordedCharacter[] };
  let storedLines: { idx: number; speaker_id: string; text: string; audio_url: string | null }[] = [];
  const scripts: string[] = [];
  const speech: Record<string, unknown>[] = [];
  const writes: string[] = [];
  const question = "तुम आ गई?";
  const first = "माँ मुस्कुराईं और बोलीं, ";
  const second = "माँ ने काँपते हुए पूछा, ";
  const text = "कमरे में आज सब लोग इंतज़ार कर रहे थे। ".repeat(24) + first + "“" + question + "”\n\n" +
    "आधी रात को किसी ने खिड़की खटखटाई। ".repeat(16) + second + "“" + question + "”";
  const uid = (idx: number) => "20000000-0000-4000-8000-00000000000" + idx;
  t.mock.method(globalThis, "fetch", async (url: string | URL, options: RequestInit = {}) => {
    const { pathname, searchParams } = new URL(url);
    const body = () => JSON.parse(String(options.body));
    if (pathname === "/v2/chat/completions") {
      const isFirst = !scripts.length;
      scripts.push(body().messages[1].content);
      const content = JSON.stringify({
        title: "घर", language: "hi-IN", characters: [{ ...mom, role: "lively_woman" }],
        segments: [
          { ...line, speaker_id: "narrator", text: isFirst ? "सब लोग इंतज़ार कर रहे थे।" : "आधी रात को किसी ने खिड़की खटखटाई।", delivery: "unknown" },
          { ...line, text: (isFirst ? first : second) + question, delivery: isFirst ? "tender" : "tense" },
        ],
      });
      return Response.json({ choices: [{ message: { content } }] });
    }
    if (pathname === "/text-to-speech") {
      speech.push(body());
      return Response.json({ audios: ["bW9jaw=="] });
    }
    if (pathname.startsWith("/storage/")) {
      if (options.method === "HEAD") return new Response(null, { status: 404 });
      return Response.json({ Key: pathname });
    }
    if (pathname.endsWith("/rpc/increment_usage")) return Response.json([{ allowed: true, used: 1, limit_val: 15 }]);
    if (options.method === "POST" || options.method === "PATCH") writes.push(pathname);
    if (pathname.endsWith("/stories")) {
      if (options.method === "POST") {
        storedStory = body();
        return Response.json({ id: storyId });
      }
      return Response.json([{ ...storedStory, id: storyId }]);
    }
    if (pathname.endsWith("/segments")) {
      if (options.method === "POST") {
        storedLines = body();
        return Response.json([]);
      }
      const id = searchParams.get("id");
      return Response.json(storedLines.map((s) => ({ ...s, id: uid(s.idx), audio_url: "original.mp3" }))
        .filter((s) => !id || "eq." + s.id === id));
    }
    if (pathname.endsWith("/recall_questions")) return Response.json([]);
    throw Error("Unexpected request to " + pathname);
  });

  const post = (data: unknown) => new Request("http://localhost", { method: "POST", body: JSON.stringify(data) });
  const response = await ingest(post({ text, language: "hi-IN", knownCharacters: [mom] }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.characters[0].role, mom.role);
  assert.ok(result.characters.every((c: RecordedCharacter) => !c.readings));
  assert.equal(scripts.length, 2);
  assert.ok(scripts[1].includes("mom: " + question + "\n</previous_lines>"));
  assert.equal(storedLines.length, 6);
  const story = await getStoryById(storyId);
  assert.ok(story?.defaultExpressive);
  assert.ok(story.characters.every((c) => !("readings" in c)));
  assert.deepEqual(story.segments.map((s) => s.direction), ["natural", "natural", "tender", "natural", "natural", "tense"]);
  for (const seg of story.segments.filter((s) => s.speakerId === "mom")) {
    assert.equal(seg.text, question);
    const directed = await play(post({ segmentId: seg.id, delivery: seg.direction }));
    assert.equal(directed.status, 200);
    assert.equal((await directed.json()).cacheHit, false);
    const original = await play(post({ segmentId: seg.id }));
    assert.equal((await original.json()).audioUrl, "original.mp3");
  }
  assert.deepEqual(writes, ["/rest/v1/stories", "/rest/v1/segments"]);
  assert.equal(speech.length, 2);
  assert.notEqual(speech[0].pitch, speech[1].pitch);
  for (const take of speech) {
    assert.equal(take.text, question);
    assert.equal(take.speaker, "roopa_hi_narration");
    assert.equal(take.language_code, "hi-IN");
    assert.ok(!("delivery" in take));
  }
});
