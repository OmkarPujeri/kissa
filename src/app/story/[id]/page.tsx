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
      <header className="h-16 border-b border-border">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center px-4 sm:px-8">
          <div className="h-5 w-48 rounded bg-paper-elevated" />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 border-l-[3px] border-border pl-4">
              <div className="h-3 w-16 rounded bg-paper-elevated" />
              <div className="h-6 w-full rounded bg-paper-elevated" />
              <div className="h-6 w-4/5 rounded bg-paper-elevated" />
            </div>
          ))}
        </div>
        <div className="hidden h-96 rounded-lg border border-border bg-surface lg:block" />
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
