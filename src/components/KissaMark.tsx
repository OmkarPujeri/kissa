import Image from "next/image";

export function KissaMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      src="/kissa-mark.png"
      alt="Kissa logo"
      width={size}
      height={size}
      unoptimized
      priority
      className="shrink-0 rounded-[22%]"
    />
  );
}
