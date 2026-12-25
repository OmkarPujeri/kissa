import { NextResponse } from "next/server";
import { z } from "zod";
import { getStoryById } from "@/lib/stories";

const IdSchema = z.uuid();

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid story id." }, { status: 400 });
  }

  try {
    const story = await getStoryById(parsed.data);
    if (!story) {
      return NextResponse.json({ error: "Story not found." }, { status: 404 });
    }
    return NextResponse.json({ story });
  } catch (err) {
    console.error("GET /api/stories/[id] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not load this story right now. Please try again." },
      { status: 500 },
    );
  }
}
