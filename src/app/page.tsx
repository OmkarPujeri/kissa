import Link from "next/link";
import { Suspense } from "react";
import { BookCard, type LibraryBook } from "@/components/BookCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { HeroStage } from "@/components/HeroStage";
import { KissaMark } from "@/components/KissaMark";
import { ReadingLoopWidget } from "@/components/ReadingLoopWidget";
import { SiteHeader } from "@/components/SiteHeader";
import { CATALOG } from "@/lib/catalog";
import { listDemoStories } from "@/lib/stories";

const LOOP_STEPS = [
  {
    step: "01",
    title: "Listen in bite-sized parts",
    body: "Drop any PDF or pick a book. Kissa splits long books into parts and performs every character in English, Hindi, Hinglish, or Marathi.",
    href: "/listen",
    cta: "Start a 3-min part",
  },
  {
    step: "02",
    title: "Answer a spoken recall",
    body: "Pause anytime for spoiler-free Q&A, then finish each part with 2 spoken recall prompts. No scores, just gentle feedback on what stuck.",
    href: "/interact",
    cta: "See recall & Q&A",
  },
  {
    step: "03",
    title: "Keep your 2027 streak",
    body: "Every recall saves a shareable Memory Card with Flashback Quiz mode and moves your 2027 reading goal forward one book at a time.",
    href: "/cards",
    cta: "Open Memory Cards",
  },
];

async function HomeContent() {
  const summaries = await listDemoStories();
  const byId = new Map(summaries.map((story) => [story.id, story]));
  const books: LibraryBook[] = CATALOG.flatMap((entry) => {
    const story = byId.get(entry.id);
    if (!story) return [];
    return [
      {
        id: entry.id,
        slug: entry.slug,
        title: entry.title,
        author: entry.author,
        category: entry.category,
        edition: entry.edition,
        editionLabel: entry.editionLabel,
        cover: entry.cover,
        coverImage: entry.coverImage,
        blurb: entry.blurb,
        language: story.language,
        voiceCount: story.characters.length,
        durationMin: Math.max(2, Math.round(story.segmentCount / 7)),
        segmentCount: story.segmentCount,
        featuredLine: entry.featuredLine,
        featuredSpeaker: entry.featuredSpeaker,
      },
    ];
  });

  const featuredSlugs = [
    "alice-wonderland",
    "idgah",
    "shyamchi-aai",
    "usne-kaha-tha",
    "pride-and-prejudice",
  ];
  const previewBooks = featuredSlugs
    .map((slug) => books.find((b) => b.slug === slug))
    .filter((b): b is LibraryBook => Boolean(b));

  return (
    <>
      {/* 1. Hero focused on Read More Books: Listen -> Spoken Recall -> 2027 Streak */}
      <section
        id="top"
        className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-12"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-5">
            <span className="hero-enter inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent-soft px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
              Read More Books · 2027 Habit Loop
            </span>

            <h1 className="hero-enter font-story text-[42px] leading-[1.02] tracking-[-0.025em] text-ink sm:text-[54px] lg:text-[56px]">
              Finish more books, and actually remember them.
            </h1>

            <p className="hero-enter-delay-1 max-w-[44ch] text-[16px] leading-[1.65] text-muted sm:text-[17px]">
              Listen to full-cast parts in English, Hindi, Hinglish, or Marathi, answer a 30-second
              spoken recall at the end, and build your Memory Cards and 2027 reading streak.
            </p>

            <div className="hero-enter-delay-2 flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/listen"
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-[14.5px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                Start Listening
              </Link>
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-surface/65 px-6 text-[14.5px] font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface"
              >
                Upload a Book PDF
              </Link>
            </div>

            <div className="hero-enter-delay-2 grid grid-cols-3 divide-x divide-border border-t border-border pt-5">
              <div className="pr-3">
                <p className="font-story text-[22px] leading-none text-ink">Listen</p>
                <p className="mt-1 text-[12px] text-muted">Multi-voice parts in 4 languages</p>
              </div>
              <div className="px-3">
                <p className="font-story text-[22px] leading-none text-ink">Recall</p>
                <p className="mt-1 text-[12px] text-muted">Spoken memory checks</p>
              </div>
              <div className="pl-3">
                <p className="font-story text-[22px] leading-none text-ink">Retain</p>
                <p className="mt-1 text-[12px] text-muted">Memory Cards &amp; 2027 streak</p>
              </div>
            </div>
          </div>

          <div className="hero-enter-delay-3 lg:col-span-7">
            <HeroStage />
          </div>
        </div>
      </section>

      {/* 2. The 3-Step Retention Loop Band */}
      <section aria-label="How Kissa helps you read and remember more books" className="border-y border-border bg-surface/40">
        <div className="mx-auto grid w-full max-w-6xl divide-y divide-border px-4 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
          {LOOP_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className={[
                "flex flex-col justify-between gap-3 py-6 md:py-7",
                idx === 0 ? "md:pr-7" : idx === 1 ? "md:px-7" : "md:pl-7",
              ].join(" ")}
            >
              <div>
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent">
                  Step {item.step}
                </span>
                <h2 className="mt-1 font-story text-[23px] leading-tight text-ink">{item.title}</h2>
                <p className="mt-1.5 text-[14.5px] leading-[1.6] text-muted">{item.body}</p>
              </div>
              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent transition-opacity hover:opacity-80"
              >
                <span>{item.cta}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Live 2027 Reading Goal, Streak & Memory Cards + Library Preview */}
      <section
        aria-labelledby="listen-preview-heading"
        className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-8 sm:py-12"
      >
        <ReadingLoopWidget />

        <ContinueListeningBar />

        <div>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2
                id="listen-preview-heading"
                className="font-story text-[32px] leading-[1.06] tracking-[-0.02em] text-ink sm:text-[38px]"
              >
                Pick a 3-minute part and try the loop.
              </h2>
              <p className="mt-1.5 text-[15px] text-muted">
                Real public-domain excerpts and clearly labelled adaptations across English, Hindi,
                Marathi, and Hinglish.
              </p>
            </div>
            <Link
              href="/listen"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-border-strong px-5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              View all {books.length} books →
            </Link>
          </div>

          <div className="no-scrollbar -mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-5">
            {previewBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:px-8 lg:grid-cols-12" aria-busy="true">
      <div className="space-y-4 lg:col-span-5">
        <div className="h-14 w-full rounded-lg bg-surface" />
        <div className="h-6 w-4/5 rounded bg-surface" />
      </div>
      <div className="h-[360px] rounded-2xl border border-border bg-surface/60 lg:col-span-7" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <SiteHeader active="home" />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeContent />
        </Suspense>
      </main>

      <footer className="border-t border-border bg-paper/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-7 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <KissaMark size={22} />
            <span className="font-story text-[20px] leading-none text-ink">kissa</span>
          </div>
          <p className="text-xs leading-relaxed sm:text-right">
            Powered by Sarvam AI: Bulbul v4 Flash, Sarvam 105B, Saaras v4, and Document AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
