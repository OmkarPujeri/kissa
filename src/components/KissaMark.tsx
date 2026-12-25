export function KissaMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="9" fill="var(--leaf)" />
      <rect x="8.5" y="12" width="3" height="8" rx="1.5" fill="var(--leaf-ink)" />
      <rect x="14.5" y="8" width="3" height="16" rx="1.5" fill="var(--leaf-ink)" />
      <rect x="20.5" y="13" width="3" height="6" rx="1.5" fill="var(--leaf-ink)" />
    </svg>
  );
}
