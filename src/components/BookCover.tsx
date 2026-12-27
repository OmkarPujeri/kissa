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
      className="relative aspect-[2/3] w-full overflow-hidden rounded-[6px] bg-paper-elevated select-none"
      style={{ boxShadow: "var(--shadow-book)" }}
    >
      <Image
        src={src}
        alt={`${title} by ${author}`}
        fill
        unoptimized={isSvg}
        priority={priority}
        sizes="(max-width: 640px) 170px, (max-width: 1024px) 200px, 220px"
        style={{ objectPosition: src.endsWith("lion-and-rabbit.jpg") ? "right" : "center" }}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />

      {/* Tactile print spine crease & subtle paper edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[6px] ring-1 ring-inset ring-black/10"
        style={{
          background:
            "linear-gradient(90deg, rgba(26,25,24,0.2) 0%, rgba(255,255,255,0.22) 2.8%, rgba(26,25,24,0.09) 5.5%, transparent 9.5%, transparent 96%, rgba(26,25,24,0.12) 100%)",
        }}
      />

      {showTitleOverlay ? (
        <div
          className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-10"
          style={{
            background:
              "linear-gradient(180deg, transparent 0%, rgba(26,25,24,0.78) 50%, rgba(26,25,24,0.95) 100%)",
          }}
        >
          <p className="font-story text-[15px] leading-[1.15] text-[#FAF9F6] line-clamp-2">{title}</p>
          <p className="mt-0.5 truncate text-[11px] text-[#E6E2D8]">{author}</p>
        </div>
      ) : null}
    </div>
  );
}
