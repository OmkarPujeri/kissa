import Image from "next/image";

export interface BookCoverProps {
  src: string;
  title: string;
  author: string;
  tag?: string;
  editionBadge?: string;
  priority?: boolean;
  showTitleOverlay?: boolean;
}

export function BookCover({
  src,
  title,
  author,
  tag,
  editionBadge,
  priority = false,
  showTitleOverlay = false,
}: BookCoverProps) {
  const isSvg = src.endsWith(".svg");

  return (
    <div
      className="relative aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-surface select-none"
      style={{ boxShadow: "var(--shadow-book)" }}
    >
      <Image
        src={src}
        alt={`${title} by ${author}`}
        fill
        unoptimized={isSvg}
        priority={priority}
        sizes="(max-width: 640px) 170px, (max-width: 1024px) 200px, 220px"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />

      {/* Subtle book spine & lighting sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/15"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 4%, transparent 10%, transparent 96%, rgba(0,0,0,0.28) 100%)",
        }}
      />

      {tag ? (
        <span className="absolute right-2.5 top-2.5 rounded-full bg-paper/85 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-ink backdrop-blur-sm ring-1 ring-white/15">
          {tag}
        </span>
      ) : null}

      {editionBadge ? (
        <span className="absolute left-2.5 top-2.5 rounded-full bg-paper/85 px-2 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.06em] text-accent backdrop-blur-sm ring-1 ring-accent/35">
          {editionBadge}
        </span>
      ) : null}

      {showTitleOverlay ? (
        <div
          className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-10"
          style={{
            background:
              "linear-gradient(180deg, transparent 0%, rgba(8,17,30,0.78) 45%, rgba(8,17,30,0.96) 100%)",
          }}
        >
          <p className="font-story text-[15px] leading-[1.15] text-ink line-clamp-2">
            {title}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted">{author}</p>
        </div>
      ) : null}
    </div>
  );
}
