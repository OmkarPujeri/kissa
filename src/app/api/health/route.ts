import { NextResponse } from "next/server";
import { CATALOG } from "@/lib/catalog";
import { getSupabaseAdmin } from "@/lib/db";
import { isLiveFeaturesEnabled } from "@/lib/rateLimit";

export async function GET() {
  const startedAt = Date.now();
  const hasSarvamKey = Boolean(process.env.SARVAM_API_KEY?.trim());
  const hasSupabaseEnv = Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );

  let dbOk = false;
  let demoStoriesCount: number | null = null;
  let cachedTranslationsCount: number | null = null;

  if (hasSupabaseEnv) {
    try {
      const supabase = getSupabaseAdmin();
      const catalogIds = CATALOG.map((b) => b.id);
      const [storiesRes, translationsRes] = await Promise.all([
        supabase
          .from("stories")
          .select("id", { count: "exact", head: true })
          .in("id", catalogIds),
        supabase
          .from("segment_translations")
          .select("segment_id", { count: "exact", head: true }),
      ]);

      if (!storiesRes.error) {
        dbOk = true;
        demoStoriesCount = storiesRes.count ?? 0;
      }
      if (!translationsRes.error) {
        cachedTranslationsCount = translationsRes.count ?? 0;
      }
    } catch {
      dbOk = false;
    }
  }

  const healthy = hasSarvamKey && hasSupabaseEnv && dbOk;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      liveFeatures: isLiveFeaturesEnabled(),
      checks: {
        sarvamConfigured: hasSarvamKey,
        supabaseConfigured: hasSupabaseEnv,
        databaseReachable: dbOk,
      },
      catalog: {
        demoStories: demoStoriesCount,
        cachedTranslations: cachedTranslationsCount,
      },
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 },
  );
}
