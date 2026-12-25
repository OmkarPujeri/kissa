import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { StoryReader } from "@/components/StoryReader";
import { getStoryById } from "@/lib/stories";

const IdSchema = z.uuid();

async function StoryLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) notFound();

  const story = await getStoryById(parsed.data);
  if (!story) notFound();

  return <StoryReader story={story} />;
}

function ReaderSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-paper" aria-busy="true">
      <header className="border-b border-border h-16">
        <div className="max-w-[62ch] mx-auto px-5 h-full flex items-center">
          <div className="h-5 w-48 rounded bg-paper-elevated" />
        </div>
      </header>
      <main className="max-w-[62ch] w-full mx-auto px-5 pt-8 space-y-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 pl-4 border-l-[3px] border-border">
            <div className="h-3 w-16 rounded bg-paper-elevated" />
            <div className="h-6 w-full rounded bg-paper-elevated" />
            <div className="h-6 w-4/5 rounded bg-paper-elevated" />
          </div>
        ))}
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
