import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { StoryReader } from "@/components/StoryReader";
import { getCatalogEntry } from "@/lib/catalog";
import { getStoryById } from "@/lib/stories";

const IdSchema = z.uuid();

async function StoryLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) notFound();

  const story = await getStoryById(parsed.data);
  if (!story) notFound();

  const catalog = getCatalogEntry(story.id);
  return (
    <StoryReader
      key={story.id}
      story={story}
      author={catalog?.author}
      coverImage={catalog?.coverImage}
      editionLabel={catalog?.editionLabel}
    />
  );
}

function ReaderSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-paper" aria-busy="true">
      <header className="h-16 border-b border-border bg-paper">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center px-4 sm:px-8">
          <div className="h-5 w-48 rounded-full bg-paper-elevated" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 pt-20 sm:px-8">
        <div className="h-[65vh] rounded-md bg-paper-elevated" />
      </main>
    </div>
  );
}

export default function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <StoryLoader params={params} />
    </Suspense>
  );
}
