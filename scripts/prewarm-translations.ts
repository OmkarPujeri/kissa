/**
 * Pre-warms DB-cached translations (and optionally Bulbul v4 Flash audio)
 * for flagship demo books across all 4 languages so judges experience instant
 * mid-chapter language switching with zero credit spend on repeat visits.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/prewarm-translations.ts
 *   npx tsx --env-file=.env.local scripts/prewarm-translations.ts --slugs=alice-wonderland,idgah,shyamchi-aai
 *   npx tsx --env-file=.env.local scripts/prewarm-translations.ts --with-audio
 */
import { getOrCreateCachedAudio } from "../src/lib/audioCache";
import { slugToUuid } from "../src/lib/catalog";
import { getSupabaseAdmin } from "../src/lib/db";
import { LANGUAGES, toSarvamLanguageCode } from "../src/lib/languages";
import { translateSegments } from "../src/lib/sarvam/translate";
import type { Character, LanguageCode } from "../src/lib/schema";
import { resolveVoice } from "../src/lib/voices";

const DEFAULT_SLUGS = ["alice-wonderland", "idgah", "shyamchi-aai"];

interface StoryRow {
  id: string;
  title: string;
  language: LanguageCode;
  characters: Character[];
}

interface SegmentRow {
  id: string;
  idx: number;
  speaker_id: string;
  text: string;
  pace: number;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const withAudio = args.includes("--with-audio");
  const force = args.includes("--force");
  const slugsArg = args.find((a) => a.startsWith("--slugs="));
  const slugs = slugsArg
    ? slugsArg
        .slice("--slugs=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_SLUGS;
  return { slugs, withAudio, force };
}

async function prewarmBook(slug: string, withAudio: boolean, force: boolean) {
  const supabase = getSupabaseAdmin();
  const storyId = slugToUuid(slug);

  const [storyRes, segRes] = await Promise.all([
    supabase
      .from("stories")
      .select("id, title, language, characters")
      .eq("id", storyId)
      .maybeSingle(),
    supabase
      .from("segments")
      .select("id, idx, speaker_id, text, pace")
      .eq("story_id", storyId)
      .order("idx", { ascending: true }),
  ]);

  if (storyRes.error) throw new Error(`Story fetch failed (${slug}): ${storyRes.error.message}`);
  if (!storyRes.data) {
    console.warn(`Skipping ${slug}: not found in stories table (run scripts/seed-demos.ts first).`);
    return;
  }
  if (segRes.error) throw new Error(`Segments fetch failed (${slug}): ${segRes.error.message}`);

  const story = storyRes.data as StoryRow;
  const segments = (segRes.data ?? []) as SegmentRow[];
  const byCharId = new Map(story.characters.map((c) => [c.id, c]));

  console.log(`\n📖 ${story.title} (${slug}, source: ${story.language}, ${segments.length} lines)`);

  for (const lang of LANGUAGES) {
    if (lang.code === story.language) continue;

    const { data: existingRows, error: readErr } = await supabase
      .from("segment_translations")
      .select("segment_id, text")
      .eq("story_id", story.id)
      .eq("language", lang.code);

    if (readErr) {
      throw new Error(
        `Could not read segment_translations (did you run updated supabase/schema.sql?): ${readErr.message}`,
      );
    }

    const existingMap = new Map<string, string>();
    for (const r of (existingRows ?? []) as Array<{ segment_id: string; text: string }>) {
      existingMap.set(r.segment_id, r.text);
    }

    const missing = force ? segments : segments.filter((s) => !existingMap.has(s.id));
    if (missing.length > 0) {
      const translated = await translateSegments({
        segments: missing.map((s) => ({ id: s.id, text: s.text })),
        sourceLanguage: story.language,
        targetLanguage: lang.code,
      });

      const { error: upsertErr } = await supabase.from("segment_translations").upsert(
        translated.map((item) => ({
          story_id: story.id,
          segment_id: item.id,
          language: lang.code,
          text: item.text,
        })),
        { onConflict: "segment_id,language" },
      );
      if (upsertErr) throw new Error(`Upsert failed (${slug}/${lang.code}): ${upsertErr.message}`);

      for (const item of translated) existingMap.set(item.id, item.text);
      console.log(`  ✓ ${lang.code}: translated & cached ${translated.length} lines`);
    } else {
      console.log(`  • ${lang.code}: all ${segments.length} lines already cached in DB`);
    }

    if (withAudio) {
      let generated = 0;
      let hits = 0;
      for (const seg of segments) {
        const text = existingMap.get(seg.id) ?? seg.text;
        const character =
          byCharId.get(seg.speaker_id) ?? byCharId.get("narrator") ?? story.characters[0];
        const speaker = resolveVoice(character, lang.code);
        const res = await getOrCreateCachedAudio({
          speaker,
          languageCode: toSarvamLanguageCode(lang.code),
          pace: seg.pace,
          text,
        });
        if (res.cacheHit) hits++;
        else generated++;
      }
      console.log(`    🔊 audio (${lang.code}): ${generated} synthesized, ${hits} cache hits`);
    }
  }
}

async function main() {
  const { slugs, withAudio, force } = parseArgs();
  console.log(`Pre-warming translations for: ${slugs.join(", ")} (withAudio=${withAudio}, force=${force})`);
  for (const slug of slugs) {
    await prewarmBook(slug, withAudio, force);
  }
  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
