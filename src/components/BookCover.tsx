import Image from "next/image";

export interface BookCoverProps {
  src: string;
  title: string;
  author: string;
  priority?: boolean;
  showTitleOverlay?: boolean;
}

export function BookCover({
  src,
  title,
  author,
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
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
      />

      {/* Subtle clothbound spine edge sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/12"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 4%, transparent 10%, transparent 96%, rgba(0,0,0,0.24) 100%)",
        }}
      />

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
