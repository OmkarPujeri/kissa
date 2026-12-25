import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/db";

const WaitlistSchema = z.object({
  email: z.email("Please enter a valid email address.").max(160),
  source: z.string().trim().min(1).max(40).default("create"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Please enter a valid email address.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("waitlist")
      .upsert(
        {
          email: normalizedEmail,
          source: parsed.data.source,
        },
        { onConflict: "email", ignoreDuplicates: true },
      );

    if (error) throw new Error(error.message);

    return NextResponse.json({
      ok: true,
      message: "You're on the list! We'll email you when Pro Credit Packs launch.",
    });
  } catch (err) {
    console.error("POST /api/waitlist failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not save your email right now. Please try again in a moment." },
      { status: 500 },
    );
  }
}
