import { z } from "zod";
import { DELIVERIES, ROLES } from "./performance";

export const DeliverySchema = z.enum(DELIVERIES);
export const VoiceRoleSchema = z.enum(ROLES);

export const SarvamLanguageCodeSchema = z.enum(["en-IN", "hi-IN", "mr-IN"]);
export type SarvamLanguageCode = z.infer<typeof SarvamLanguageCodeSchema>;

// App-level languages. "hinglish" is code-mixed Hindi + English and maps to hi-IN for Sarvam calls.
export const LanguageCodeSchema = z.enum(["en-IN", "hi-IN", "mr-IN", "hinglish"]);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const ArchetypeSchema = z.enum([
  "narrator_hi",
  "lion_hi",
  "rabbit_hi",
  "narrator_en",
  "bright_female",
  "calm_female",
  "warm_male",
  "bright_male",
]);
export type Archetype = z.infer<typeof ArchetypeSchema>;

export const CharacterColorSchema = z.enum(["ink", "lion", "rabbit", "plum"]);
export type CharacterColor = z.infer<typeof CharacterColorSchema>;

export const CharacterSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]+$/, "character id must be lowercase alphanumeric, _ or -"),
  name: z.string().min(1).max(60),
  persona: z.string().min(1).max(300),
  archetype: ArchetypeSchema,
  color: CharacterColorSchema.optional(),
  role: VoiceRoleSchema.optional(),
});
export type Character = z.infer<typeof CharacterSchema>;

export const SegmentInputSchema = z.object({
  idx: z.number().int().min(0),
  speaker_id: z.string().min(1),
  text: z.string().trim().min(1).max(280, "Each segment must stay under 280 characters"),
  pace: z.number().min(0.5).max(2.0).default(1.0),
  pause_after_ms: z.number().int().min(0).max(5000).default(400),
});
export type SegmentInput = z.infer<typeof SegmentInputSchema>;

export const RecallQuestionInputSchema = z.object({
  position: z.number().int().min(0),
  question: z.string().trim().min(1).max(300),
  key_points: z.array(z.string().trim().min(1).max(200)).min(2).max(5),
});
export type RecallQuestionInput = z.infer<typeof RecallQuestionInputSchema>;

export const DemoStorySchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/, "slug must be lowercase letters, numbers, or hyphens"),
    title: z.string().trim().min(1).max(120),
    language: LanguageCodeSchema,
    characters: z.array(CharacterSchema).min(2).max(5),
    segments: z.array(SegmentInputSchema).min(4).max(80),
    recall_questions: z.array(RecallQuestionInputSchema).length(2),
  })
  .superRefine((story, ctx) => {
    const speakerIds = new Set(story.characters.map((c) => c.id));
    if (speakerIds.size !== story.characters.length) {
      ctx.addIssue({
        code: "custom",
        path: ["characters"],
        message: "Duplicate character id found",
      });
    }

    story.segments.forEach((seg, i) => {
      if (seg.idx !== i) {
        ctx.addIssue({
          code: "custom",
          path: ["segments", i, "idx"],
          message: `Segment idx must be sequential (expected ${i}, got ${seg.idx})`,
        });
      }
      if (!speakerIds.has(seg.speaker_id)) {
        ctx.addIssue({
          code: "custom",
          path: ["segments", i, "speaker_id"],
          message: `Unknown speaker_id "${seg.speaker_id}"`,
        });
      }
    });

    const totalChars = story.segments.reduce((sum, s) => sum + s.text.length, 0);
    if (totalChars < 800 || totalChars > 4000) {
      ctx.addIssue({
        code: "custom",
        path: ["segments"],
        message: `Total story length (${totalChars} chars) should be between 800 and 4000 chars`,
      });
    }
  });

export type DemoStory = z.infer<typeof DemoStorySchema>;
