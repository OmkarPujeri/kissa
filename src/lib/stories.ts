import { getSupabaseAdmin } from "./db";
import type { Character, LanguageCode } from "./schema";
import type { RecallQuestionPublic, SegmentItem, StoryDetail, StorySummary } from "./types";

interface StoryRow {
  id: string;
  title: string;
  language: LanguageCode;
  is_demo: boolean;
  characters: Character[];
  created_at: string;
}

interface SegmentRow {
  id: string;
  story_id: string;
  idx: number;
  speaker_id: string;
  text: string;
  pace: number;
  pause_after_ms: number;
  audio_url: string | null;
}

interface RecallQuestionRow {
  id: string;
  position: number;
  question: string;
}

export async function listDemoStories(): Promise<StorySummary[]> {
  const supabase = getSupabaseAdmin();

  const { data: stories, error } = await supabase
    .from("stories")
    .select("id, title, language, is_demo, characters, created_at")
    .eq("is_demo", true)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Failed to load demo stories: ${error.message}`);

  const rows = (stories ?? []) as StoryRow[];
  if (rows.length === 0) return [];

  const { data: counts, error: countErr } = await supabase
    .from("segments")
    .select("story_id")
    .in(
      "story_id",
      rows.map((r) => r.id),
    );

  if (countErr) throw new Error(`Failed to count segments: ${countErr.message}`);

  const countMap = new Map<string, number>();
  for (const row of counts ?? []) {
    const id = (row as { story_id: string }).story_id;
    countMap.set(id, (countMap.get(id) ?? 0) + 1);
  }

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    language: r.language,
    isDemo: r.is_demo,
    characters: r.characters,
    segmentCount: countMap.get(r.id) ?? 0,
    createdAt: r.created_at,
  }));
}

export async function getStoryById(id: string): Promise<StoryDetail | null> {
  const supabase = getSupabaseAdmin();

  const { data: story, error: storyErr } = await supabase
    .from("stories")
    .select("id, title, language, is_demo, characters, created_at")
    .eq("id", id)
    .maybeSingle();

  if (storyErr) throw new Error(`Failed to load story: ${storyErr.message}`);
  if (!story) return null;

  const s = story as StoryRow;

  const [segRes, qRes] = await Promise.all([
    supabase
      .from("segments")
      .select("id, story_id, idx, speaker_id, text, pace, pause_after_ms, audio_url")
      .eq("story_id", id)
      .order("idx", { ascending: true }),
    supabase
      .from("recall_questions")
      .select("id, position, question")
      .eq("story_id", id)
      .order("position", { ascending: true }),
  ]);

  if (segRes.error) throw new Error(`Failed to load segments: ${segRes.error.message}`);
  if (qRes.error) throw new Error(`Failed to load recall questions: ${qRes.error.message}`);

  const segments: SegmentItem[] = ((segRes.data ?? []) as SegmentRow[]).map((seg) => ({
    id: seg.id,
    storyId: seg.story_id,
    idx: seg.idx,
    speakerId: seg.speaker_id,
    text: seg.text,
    pace: seg.pace,
    pauseAfterMs: seg.pause_after_ms,
    audioUrl: seg.audio_url,
  }));

  const recallQuestions: RecallQuestionPublic[] = ((qRes.data ?? []) as RecallQuestionRow[]).map((q) => ({
    id: q.id,
    position: q.position,
    question: q.question,
  }));

  return {
    id: s.id,
    title: s.title,
    language: s.language,
    isDemo: s.is_demo,
    characters: s.characters,
    segments,
    recallQuestions,
    createdAt: s.created_at,
  };
}
