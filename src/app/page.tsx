import Link from "next/link";
import { Suspense } from "react";
import { BookCard, type LibraryBook } from "@/components/BookCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { HeroStage } from "@/components/HeroStage";
import { KissaMark } from "@/components/KissaMark";
import { SiteHeader } from "@/components/SiteHeader";
import { CATALOG } from "@/lib/catalog";
import { listDemoStories } from "@/lib/stories";

const PILLARS = [
  {
    title: "Create in 4 languages",
    body: "Upload a PDF, snap a page, or paste text. Cast every speaker in English, Hindi, Hinglish, or Marathi.",
    href: "/create",
    cta: "Open Studio",
  },
  {
    title: "Listen to full casts",
    body: "Every character holds a distinct Sarvam Bulbul voice so dialogue sounds like a real performance.",
    href: "/listen",
    cta: "Browse Library",
  },
  {
    title: "Interact without spoilers",
    body: "Pause any paragraph to ask characters questions by voice and save Chapter Memory Cards.",
    href: "/interact",
    cta: "See How It Works",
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
    "sherlock-bohemia",
    "pride-and-prejudice",
  ];
  const previewBooks = featuredSlugs
    .map((slug) => books.find((b) => b.slug === slug))
    .filter((b): b is LibraryBook => Boolean(b));

  return (
    <>
      {/* 1. Above-the-Fold Apple-style Asymmetric Hero: Pitch + Live Interactive Transformation Stage */}
      <section
        id="top"
        className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-12"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-5">
            <h1 className="hero-enter font-story text-[44px] leading-[1.01] tracking-[-0.025em] text-ink sm:text-[56px] lg:text-[60px]">
              Turn any book into a full-cast audiobook.
            </h1>

            <p className="hero-enter-delay-1 max-w-[44ch] text-[16px] leading-[1.65] text-muted sm:text-[17px]">
              Drop a PDF or paste a chapter. Kissa casts every character in English, Hindi,
              Hinglish, or Marathi, and lets you pause anytime to talk to the story without
              spoilers.
            </p>

            <div className="hero-enter-delay-2 flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/create"
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-[14.5px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                Convert Your Book
              </Link>
              <Link
                href="/listen"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-surface/65 px-6 text-[14.5px] font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface"
              >
                Browse Library
              </Link>
            </div>

            <div className="hero-enter-delay-2 grid grid-cols-3 divide-x divide-border border-t border-border pt-5">
              <div className="pr-3">
                <p className="font-story text-[22px] leading-none text-ink">4</p>
                <p className="mt-1 text-[12px] text-muted">Indian &amp; English languages</p>
              </div>
              <div className="px-3">
                <p className="font-story text-[22px] leading-none text-ink">Full cast</p>
                <p className="mt-1 text-[12px] text-muted">Distinct character voices</p>
              </div>
              <div className="pl-3">
                <p className="font-story text-[22px] leading-none text-ink">0 spoilers</p>
                <p className="mt-1 text-[12px] text-muted">Live voice Q&amp;A</p>
              </div>
            </div>
          </div>

          <div className="hero-enter-delay-3 lg:col-span-7">
            <HeroStage />
          </div>
        </div>
      </section>

      {/* 2. Precision 3-Pillar Hairline Band (Zero wasted space, crisp dividers) */}
      <section aria-label="Core capabilities" className="border-y border-border bg-surface/40">
        <div className="mx-auto grid w-full max-w-6xl divide-y divide-border px-4 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
          {PILLARS.map((item, idx) => (
            <div
              key={item.title}
              className={[
                "flex flex-col justify-between gap-3 py-6 md:py-7",
                idx === 0 ? "md:pr-7" : idx === 1 ? "md:px-7" : "md:pl-7",
              ].join(" ")}
            >
              <div>
                <h2 className="font-story text-[23px] leading-tight text-ink">{item.title}</h2>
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

      {/* 3. Compact Listen Preview Strip */}
      <section
        aria-labelledby="listen-preview-heading"
        className="mx-auto w-full max-w-6xl space-y-8 px-4 py-12 sm:px-8 sm:py-14"
      >
        <ContinueListeningBar />

        <div>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2
              id="listen-preview-heading"
              className="font-story text-[32px] leading-[1.06] tracking-[-0.02em] text-ink sm:text-[38px]"
            >
              Or start listening right away.
            </h2>
            <p className="mt-1.5 text-[15px] text-muted">
              Full-cast editions ready to play across English, Hindi, Marathi, and Hinglish.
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
