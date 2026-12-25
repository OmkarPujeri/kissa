"use client";

export interface MicButtonProps {
  characterName: string;
  disabled?: boolean;
  onOpenAsk: () => void;
  label?: string;
  className?: string;
  fullWidth?: boolean;
}

export function MicButton({
  characterName,
  disabled = false,
  onOpenAsk,
  label,
  className = "",
  fullWidth = true,
}: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpenAsk}
      disabled={disabled}
      className={[
        "inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer",
        fullWidth ? "w-full" : "w-auto",
        className,
      ].join(" ")}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
      <span className="truncate">{label ?? `Ask ${characterName}`}</span>
    </button>
  );
}
