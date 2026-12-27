import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { HeroStage } from "@/components/HeroStage";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { slugToUuid } from "@/lib/catalog";
import { libraryBooks } from "@/lib/library";

async function Picks() {
  const books = await libraryBooks().catch(() => null);
  if (!books)
    return (
      <p className="text-muted">
        The shelf is temporarily unavailable. You can still play the sample above.
      </p>
    );
  const picks = [
    "idgah",
    "sherlock-bohemia",
    "shyamchi-aai",
    "pride-and-prejudice",
    "alice-wonderland",
    "mystery",
  ];
  const shelf = picks.flatMap((slug) => books.filter((book) => book.slug === slug)).slice(0, 5);
  if (!shelf.length)
    return (
      <Link className="text-link" href="/create">
        Create your first audiobook <ArrowRight size={16} />
      </Link>
    );
  return (
    <section className="border-t border-border pt-9 sm:pt-11">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="font-story text-[30px] leading-none tracking-tight sm:text-[40px]">
          From the library
        </h2>
        <Link href="/listen" className="text-link">
          View all <ArrowRight size={16} />
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-3 pt-2 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0 lg:gap-9">
        {shelf.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </section>
  );
}

const questions = [
  [
    "How do I ask a character a question?",
    "Open a chapter and choose Ask. Pick a character, then speak or type. Kissa uses only the story up to your current line to generate the reply.",
  ],
  [
    "Can I switch languages as I listen?",
    "Yes. Use the language menu at the top of the reader to switch between English, Hindi, Marathi and Hinglish. You’ll stay on the same line.",
  ],
  [
    "Can I bring my own book?",
    "Choose Create to add a PDF, a page photo or pasted text. Review the text, choose a language and Kissa will give the characters their own voices.",
  ],
  [
    "Where is my progress saved?",
    "Your place, bookmarks, highlights and memory cards are saved in this browser. After a chapter, choose Recall and answer the questions to make a card you can review later.",
  ],
];

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />
      <main className="site-width" id="main-content">
        <HeroStage storyId={slugToUuid("alice-wonderland")} />
        <div className="space-y-9">
          <ContinueListeningBar />
          <Suspense fallback={<div className="h-80" aria-busy="true" />}>
            <Picks />
          </Suspense>
        </div>
        <section className="my-16 grid gap-6 border-t border-border pt-10 md:my-20 md:grid-cols-[1fr_1.6fr]">
          <h2 className="font-story text-[36px] tracking-tight">Using Kissa</h2>
          <div className="divide-y divide-border border-b border-border">
            {questions.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium">
                  {question}{" "}
                  <Plus className="shrink-0 transition-transform group-open:rotate-45" size={18} />
                </summary>
                <p className="max-w-[62ch] pb-6 leading-relaxed text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
