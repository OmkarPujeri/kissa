import type { CSSProperties, ReactNode } from "react";
import { Bookmark, Check } from "lucide-react";
import type { CharacterColor } from "@/lib/schema";

export function BookPage({
  children,
  ribbon,
  label,
}: {
  children: ReactNode;
  ribbon: ReactNode;
  label: string;
}) {
  return (
    <article aria-label={label} className="bound-page">
      <div className="page-leaf">{children}</div>
      {ribbon}
    </article>
  );
}

export function Ribbon({ saved, onClick, label }: { saved: boolean; onClick: () => void; label: string }) {
  return (
    <button
      className="book-ribbon"
      type="button"
      aria-pressed={saved}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {saved ? <Check size={17} /> : <Bookmark size={16} />}
    </button>
  );
}

const marker = { ink: "narrator", lion: "a", rabbit: "b", plum: "c" };

export function Ink({
  children,
  color,
  progress,
}: {
  children: ReactNode;
  color: CharacterColor;
  progress: number;
}) {
  return (
    <span
      className="ink-stroke"
      data-active={progress > 0}
      style={
        {
          "--wash": "var(--hl-" + marker[color] + "-bg)",
          "--sweep": progress + "%",
        } as CSSProperties
      }
    >
      {children}
    </span>
  );
}
