import { NextResponse } from "next/server";
import { listDemoStories } from "@/lib/stories";

export async function GET() {
  try {
    const stories = await listDemoStories();
    return NextResponse.json({ stories });
  } catch (err) {
    console.error("GET /api/stories failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not load stories right now. Please try again in a moment." },
      { status: 500 },
    );
  }
}
