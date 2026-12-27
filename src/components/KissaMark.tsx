import Image from "next/image";

export function KissaMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      src="/kissa-mark.webp"
      alt="Kissa logo"
      width={size}
      height={size}
      unoptimized
      loading="eager"
      className="shrink-0 rounded-[22%]"
    />
  );
}
