import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "./db";

export type RateLimitKind = "ask" | "recall" | "ingest" | "scan" | "translate" | "preview";

const DAILY_LIMITS: Record<RateLimitKind, number> = {
  ask: 10,
  recall: 10,
  ingest: 2,
  scan: 2,
  translate: 12,
  preview: 25,
};

export function isLiveFeaturesEnabled(): boolean {
  return process.env.LIVE_FEATURES?.trim().toLowerCase() !== "off";
}

function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "kissa-default-salt";
  return createHash("sha256").update(`${salt}:${ip}`, "utf8").digest("hex");
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
}

export async function checkAndIncrementUsage(
  req: Request,
  kind: RateLimitKind,
): Promise<RateLimitResult> {
  const limit = DAILY_LIMITS[kind];
  const ipHash = hashIp(getClientIp(req));
  const day = todayUtc();

  try {
    const supabase = getSupabaseAdmin();

    const { data: existing, error: readErr } = await supabase
      .from("usage")
      .select("count")
      .eq("ip_hash", ipHash)
      .eq("day", day)
      .eq("kind", kind)
      .maybeSingle();

    if (readErr) throw new Error(readErr.message);

    const currentCount =
      existing && typeof (existing as { count?: unknown }).count === "number"
        ? (existing as { count: number }).count
        : 0;

    if (currentCount >= limit) {
      return { allowed: false, limit, used: currentCount, remaining: 0 };
    }

    const nextCount = currentCount + 1;
    const { error: upsertErr } = await supabase.from("usage").upsert(
      {
        ip_hash: ipHash,
        day,
        kind,
        count: nextCount,
      },
      { onConflict: "ip_hash,day,kind" },
    );

    if (upsertErr) throw new Error(upsertErr.message);

    return {
      allowed: true,
      limit,
      used: nextCount,
      remaining: Math.max(0, limit - nextCount),
    };
  } catch (err) {
    // Log without blocking real visitors if the usage table experiences a transient hiccup.
    console.error("Rate limit check error:", err instanceof Error ? err.message : err);
    return { allowed: true, limit, used: 0, remaining: limit };
  }
}
