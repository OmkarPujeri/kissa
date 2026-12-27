"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { BookPage, Ink } from "@/components/BookPage";
import { LANGUAGES, toSarvamLanguageCode } from "@/lib/languages";
import { PREVIEW_BY_LANGUAGE } from "@/lib/preview";
import type { LanguageCode } from "@/lib/schema";

export function HeroStage({ storyId }: { storyId: string }) {
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "playing" | "paused" | "ended" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const preview = PREVIEW_BY_LANGUAGE[language];
  const playing = status === "playing";
  const href = "/story/" + storyId + "?lang=" + language;

  useLayoutEffect(() => {
    const player = audio.current;
    return () => {
      // Next hides cached pages. Keep the control in sync when Back restores this sample.
      player?.pause();
      setStatus((previous) => (previous === "playing" ? "paused" : previous));
    };
  }, []);

  function play(i: number, lang = language, resume = false) {
    const player = audio.current;
    if (!player) return;
    if (!resume) {
      player.src = PREVIEW_BY_LANGUAGE[lang].lines[i].audioUrl;
      setProgress(0);
    }
    setIndex(i);
    setStatus("playing");
    void player.play().catch((e) => {
      if (e.name !== "AbortError") setStatus("error");
    });
  }

  function toggle(i: number) {
    if (i === index && playing) {
      audio.current?.pause();
      setStatus("paused");
    } else {
      play(i, language, i === index && status === "paused");
    }
  }

  return (
    <section className="sample-stage">
      <div className="sample-copy">
        <h1 className="font-story">
          Audiobooks you
          <br />
          can <em>talk to.</em>
        </h1>
        <p className="mt-5 max-w-[41ch] text-pretty text-base leading-relaxed text-muted sm:text-[18px]">
          Listen to a full cast in English, Hindi, Marathi or Hinglish. Pause to ask a character a question
          without spoiling the story.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button className="ink-button min-w-40" onClick={() => toggle(status === "ended" ? 0 : index)}>
            {playing ? (
              <Pause fill="currentColor" size={16} />
            ) : status === "ended" ? (
              <RotateCcw size={16} />
            ) : (
              <Play fill="currentColor" size={16} />
            )}
            {playing
              ? "Pause sample"
              : status === "paused"
                ? "Resume sample"
                : status === "ended"
                  ? "Play again"
                  : "Play sample"}
          </button>
          <Link href="/listen" className="text-link">
            Browse library <ArrowRight size={16} />
          </Link>
        </div>
        {status === "error" && (
          <p role="alert" className="mt-3 text-sm text-danger">
            Audio unavailable. Try again or open the chapter to read.
          </p>
        )}
        <div className="sample-language" role="group" aria-label="Sample language">
          {LANGUAGES.map(({ code, nativeLabel, label }) => (
            <button
              key={code}
              className="min-h-11 min-w-11"
              aria-pressed={language === code}
              lang={toSarvamLanguageCode(code)}
              title={label}
              onClick={() => {
                if (code === language) return;
                setLanguage(code);
                if (playing) play(index, code);
                else {
                  setProgress(0);
                  setIndex(0);
                  setStatus("idle");
                }
              }}
            >
              {nativeLabel}
            </button>
          ))}
        </div>
      </div>

      <audio
        ref={audio}
        onPause={({ currentTarget }) => {
          if (currentTarget.paused && !currentTarget.ended && !currentTarget.error) {
            setStatus((previous) => (previous === "playing" ? "paused" : previous));
          }
        }}
        onTimeUpdate={(e) => {
          const player = e.currentTarget;
          if (player.duration) setProgress((player.currentTime / player.duration) * 100);
        }}
        onEnded={() => {
          if (index + 1 < preview.lines.length) play(index + 1);
          else setStatus("ended");
        }}
      />

      <div className="sample-book">
        <BookPage
          label="Alice in Wonderland audio sample"
          ribbon={
            <Link
              className="book-ribbon"
              href={href}
              aria-label="Open Alice in the reader"
              title="Open chapter"
            >
              <span className="font-story text-[23px] italic">k</span>
            </Link>
          }
        >
          <div className="folio-heading">
            <h2 className="font-story">{preview.book}</h2>
            <p className="font-story italic">{preview.author}</p>
          </div>
          <div
            key={language}
            className="sample-script font-typewriter"
            lang={toSarvamLanguageCode(language)}
          >
            {preview.lines.map((line, i) => (
              <div key={line.id}>
                {i === 1 && (
                  <Image
                    alt=""
                    width={108}
                    height={162}
                    className="rabbit-print"
                    src="/white-rabbit.webp"
                    unoptimized
                    loading="eager"
                  />
                )}
                <button className="sample-line" aria-current={index === i} onClick={() => toggle(i)}>
                  <span className="sr-only">{playing && index === i ? "Pause " : "Play "}</span>
                  <span className="voice-label font-story">{line.name}</span>
                  <Ink
                    color={line.color}
                    progress={index === i ? (status === "idle" ? 100 : Math.max(3, progress)) : 0}
                  >
                    {line.speaker === "narrator" ? line.text : "“" + line.text + "”"}
                  </Ink>
                </button>
              </div>
            ))}
          </div>
          <div className="folio-foot">
            <span className="font-story italic text-muted">Chapter I</span>
            <Link href={href} className="text-link min-h-11">
              Open chapter <ArrowRight size={15} />
            </Link>
          </div>
        </BookPage>
      </div>
    </section>
  );
}
