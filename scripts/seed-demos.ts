import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  computeAudioHash,
  DEFAULT_TTS_MODEL,
  getOrCreateCachedAudio,
  getPublicAudioUrl,
} from "../src/lib/audioCache";
import { getSupabaseAdmin } from "../src/lib/db";
import { toSarvamLanguageCode } from "../src/lib/languages";
import { DemoStorySchema, type DemoStory } from "../src/lib/schema";
import { resolveVoice } from "../src/lib/voices";

const DEMOS_DIR = join(process.cwd(), "data", "demos");

function slugToUuid(slug: string): string {
  const hex = createHash("sha256").update(`kissa-demo:${slug}`).digest("hex").slice(0, 32);
  // Format deterministically as a valid RFC 4122 v4-shaped UUID
  const part3 = `4${hex.slice(13, 16)}`;
  const variantNibble = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const part4 = `${variantNibble}${hex.slice(17, 20)}`;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${part3}-${part4}-${hex.slice(20, 32)}`;
}

async function loadDemos(): Promise<DemoStory[]> {
  const files = (await readdir(DEMOS_DIR)).filter((f) => f.endsWith(".json")).sort();
  if (files.length === 0) {
    throw new Error(`No demo JSON files found in ${DEMOS_DIR}`);
  }

  const demos: DemoStory[] = [];
  for (const file of files) {
    const raw = await readFile(join(DEMOS_DIR, file), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    const result = DemoStorySchema.safeParse(parsed);
    if (!result.success) {
      const issues = result.error.issues
        .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("\n");
      throw new Error(`Invalid demo file ${file}:\n${issues}`);
    }
    demos.push(result.data);
  }
  return demos;
}

async function checkCacheMisses(demos: DemoStory[]): Promise<number> {
  let misses = 0;
  for (const demo of demos) {
    const byId = new Map(demo.characters.map((c) => [c.id, c]));
    for (const seg of demo.segments) {
      const character = byId.get(seg.speaker_id);
      if (!character) continue;
      const speaker = resolveVoice(character, demo.language, demo.slug);
      const hash = computeAudioHash({
        model: DEFAULT_TTS_MODEL,
        speaker,
        languageCode: toSarvamLanguageCode(demo.language),
        pace: seg.pace,
        text: seg.text,
      });
      const url = getPublicAudioUrl(`${hash}.mp3`);
      const res = await fetch(url, { method: "HEAD" });
      if (!res.ok) misses++;
    }
  }
  return misses;
}

async function seedDemo(demo: DemoStory, opts: { withAudio: boolean }) {
  const supabase = getSupabaseAdmin();
  const storyId = slugToUuid(demo.slug);
  const byId = new Map(demo.characters.map((c) => [c.id, c]));

  const { error: storyErr } = await supabase.from("stories").upsert(
    {
      id: storyId,
      title: demo.title,
      language: demo.language,
      is_demo: true,
      characters: demo.characters,
    },
    { onConflict: "id" },
  );
  if (storyErr) throw new Error(`Story upsert failed (${demo.slug}): ${storyErr.message}`);

  // Replace recall questions cleanly so edits never leave stale rows.
  const { error: delQErr } = await supabase.from("recall_questions").delete().eq("story_id", storyId);
  if (delQErr) throw new Error(`Recall delete failed (${demo.slug}): ${delQErr.message}`);

  const { error: insQErr } = await supabase.from("recall_questions").insert(
    demo.recall_questions.map((q) => ({
      story_id: storyId,
      position: q.position,
      question: q.question,
      key_points: q.key_points,
    })),
  );
  if (insQErr) throw new Error(`Recall insert failed (${demo.slug}): ${insQErr.message}`);

  // Remove any trailing segments if the script got shorter.
  const { error: trimErr } = await supabase
    .from("segments")
    .delete()
    .eq("story_id", storyId)
    .gte("idx", demo.segments.length);
  if (trimErr) throw new Error(`Segment trim failed (${demo.slug}): ${trimErr.message}`);

  // Load existing segments so we only clear stale translations for lines whose text changed.
  const { data: prevSegs } = await supabase
    .from("segments")
    .select("id, idx, text")
    .eq("story_id", storyId);
  const prevByIdx = new Map<number, { id: string; text: string }>();
  for (const row of (prevSegs ?? []) as Array<{ id: string; idx: number; text: string }>) {
    prevByIdx.set(row.idx, { id: row.id, text: row.text });
  }

  let generated = 0;
  let cached = 0;

  for (const seg of demo.segments) {
    let audioUrl: string | null = null;
    if (opts.withAudio) {
      const character = byId.get(seg.speaker_id);
      if (!character) throw new Error(`Missing character ${seg.speaker_id} in ${demo.slug}`);
      const speaker = resolveVoice(character, demo.language, demo.slug);
      const res = await getOrCreateCachedAudio({
        speaker,
        languageCode: toSarvamLanguageCode(demo.language),
        pace: seg.pace,
        text: seg.text,
      });
      audioUrl = res.audioUrl;
      if (res.cacheHit) cached++;
      else generated++;
    }

    const prev = prevByIdx.get(seg.idx);
    const textChanged = prev && prev.text !== seg.text;

    const row: Record<string, unknown> = {
      story_id: storyId,
      idx: seg.idx,
      speaker_id: seg.speaker_id,
      text: seg.text,
      pace: seg.pace,
      pause_after_ms: seg.pause_after_ms,
    };
    if (audioUrl !== null) row.audio_url = audioUrl;
    else if (textChanged) row.audio_url = null;

    const { error: segErr } = await supabase
      .from("segments")
      .upsert(row, { onConflict: "story_id,idx" });
    if (segErr) throw new Error(`Segment upsert failed (${demo.slug}#${seg.idx}): ${segErr.message}`);

    if (textChanged && prev) {
      await supabase.from("segment_translations").delete().eq("segment_id", prev.id);
    }
  }

  console.log(
    `Seeded "${demo.title}" (${storyId}): ${demo.segments.length} segments, ${demo.recall_questions.length} recall questions` +
      (opts.withAudio ? ` [audio: ${generated} generated, ${cached} cached]` : " [db only]"),
  );
}

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // rely on existing env
  }

  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const withAudio = args.has("--with-audio");
  const allowMany = args.has("--yes");

  const demos = await loadDemos();
  const totalSegs = demos.reduce((n, d) => n + d.segments.length, 0);
  console.log(`Validated ${demos.length} demo(s), ${totalSegs} total segments:`);
  for (const d of demos) {
    const chars = d.characters.map((c) => `${c.id}(${resolveVoice(c, d.language, d.slug)})`).join(", ");
    const totalChars = d.segments.reduce((n, s) => n + s.text.length, 0);
    console.log(`  - ${d.slug}: "${d.title}" [${d.language}], ${totalChars} chars, ${d.segments.length} segments, cast: ${chars}`);
  }

  if (dryRun) {
    const misses = await checkCacheMisses(demos);
    console.log(`Dry run complete. Uncached TTS clips needed: ${misses}/${totalSegs}`);
    return;
  }

  if (withAudio && !allowMany) {
    const misses = await checkCacheMisses(demos);
    if (misses > 20) {
      console.error(
        `Refusing to make ${misses} TTS API calls without --yes (CLAUDE.md rule 10: ask before >20 calls).`,
      );
      process.exit(1);
    }
  }

  // Remove stale demo rows that were dropped from data/demos/
  const validIds = new Set(demos.map((d) => slugToUuid(d.slug)));
  const supabase = getSupabaseAdmin();
  const { data: existingDemos } = await supabase
    .from("stories")
    .select("id, title")
    .eq("is_demo", true);
  for (const row of (existingDemos ?? []) as Array<{ id: string; title: string }>) {
    if (!validIds.has(row.id)) {
      const { error: delErr } = await supabase.from("stories").delete().eq("id", row.id);
      if (delErr) {
        console.warn(`Could not delete retired demo "${row.title}" (${row.id}): ${delErr.message}`);
      } else {
        console.log(`Removed retired demo "${row.title}" (${row.id})`);
      }
    }
  }

  for (const demo of demos) {
    await seedDemo(demo, { withAudio });
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
