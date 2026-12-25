import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "./db";

export type RateLimitKind =
  | "ask"
  | "recall"
  | "ingest"
  | "scan"
  | "translate"
  | "preview"
  | "tts";

// Per-visitor daily limits (by salted IP hash).
// Sized so a visitor can upload and listen all the way through multiple full 60-line chapters
// without hitting an artificial mid-chapter stop.
const DAILY_LIMITS: Record<RateLimitKind, number> = {
  ask: 40,
  recall: 40,
  ingest: 15,
  scan: 10,
  translate: 30,
  preview: 60,
  tts: 300,
};

// Global daily circuit breaker across ALL visitors combined.
// Once hit, live AI pauses gracefully while all pre-cached library books stay playable.
const GLOBAL_DAILY_LIMITS: Record<RateLimitKind, number> = {
  ingest: 120,
  scan: 80,
  ask: 400,
  recall: 400,
  translate: 200,
  preview: 400,
  tts: 2500,
};

const GLOBAL_IP_HASH = "__global__";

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
  scope?: "global" | "ip";
  limit: number;
  used: number;
  remaining: number;
}

export function globalBreakerMessage(feature: string): string {
  return `${feature} has reached today's live AI limit and is paused until tomorrow. All pre-cached library books still play normally.`;
}

export async function checkAndIncrementUsage(
  req: Request,
  kind: RateLimitKind,
): Promise<RateLimitResult> {
  const ipLimit = DAILY_LIMITS[kind];
  const globalLimit = GLOBAL_DAILY_LIMITS[kind];
  const ipHash = hashIp(getClientIp(req));
  const day = todayUtc();

  try {
    const supabase = getSupabaseAdmin();

    // Prefer atomic Postgres RPC (uses pg_advisory_xact_lock to prevent concurrent races).
    const { data: rpcData, error: rpcErr } = await supabase.rpc("increment_usage", {
      p_ip_hash: ipHash,
      p_day: day,
      p_kind: kind,
      p_ip_limit: ipLimit,
      p_global_limit: globalLimit,
    });

    if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
      const row = rpcData[0] as {
        allowed: boolean;
        scope: "global" | "ip" | null;
        used: number;
        limit_val: number;
      };
      return {
        allowed: Boolean(row.allowed),
        scope: row.scope ?? undefined,
        limit: row.limit_val,
        used: row.used,
        remaining: Math.max(0, row.limit_val - row.used),
      };
    }

    // Fallback when increment_usage RPC has not yet been applied in Supabase.
    const { data: rows, error: readErr } = await supabase
      .from("usage")
      .select("ip_hash, count")
      .in("ip_hash", [GLOBAL_IP_HASH, ipHash])
      .eq("day", day)
      .eq("kind", kind);

    if (readErr) throw new Error(readErr.message);

    let globalCount = 0;
    let ipCount = 0;
    for (const row of (rows ?? []) as Array<{ ip_hash: string; count: number }>) {
      if (row.ip_hash === GLOBAL_IP_HASH && typeof row.count === "number") {
        globalCount = row.count;
      } else if (row.ip_hash === ipHash && typeof row.count === "number") {
        ipCount = row.count;
      }
    }

    if (globalCount >= globalLimit) {
      return {
        allowed: false,
        scope: "global",
        limit: globalLimit,
        used: globalCount,
        remaining: 0,
      };
    }

    if (ipCount >= ipLimit) {
      return {
        allowed: false,
        scope: "ip",
        limit: ipLimit,
        used: ipCount,
        remaining: 0,
      };
    }

    const nextGlobal = globalCount + 1;
    const nextIp = ipCount + 1;

    const { error: upsertErr } = await supabase.from("usage").upsert(
      [
        { ip_hash: GLOBAL_IP_HASH, day, kind, count: nextGlobal },
        { ip_hash: ipHash, day, kind, count: nextIp },
      ],
      { onConflict: "ip_hash,day,kind" },
    );

    if (upsertErr) throw new Error(upsertErr.message);

    return {
      allowed: true,
      limit: ipLimit,
      used: nextIp,
      remaining: Math.max(0, ipLimit - nextIp),
    };
  } catch (err) {
    // Log without blocking real visitors if the usage table experiences a transient hiccup.
    console.error("Rate limit check error:", err instanceof Error ? err.message : err);
    return { allowed: true, limit: ipLimit, used: 0, remaining: ipLimit };
  }
}
