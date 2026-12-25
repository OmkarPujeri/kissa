// Subtle midnight starfield backdrop for Kissa's night-sky atmosphere.
// Pure declarative CSS dots (no heavy canvas loops, zero main-thread jank).

const STARS: Array<{ x: number; y: number; size: number; duration: number; delay: number; gold?: boolean }> = [
  { x: 6, y: 8, size: 1.5, duration: 5.5, delay: 0.2 },
  { x: 14, y: 18, size: 1, duration: 7.2, delay: 1.1 },
  { x: 22, y: 6, size: 2, duration: 6.1, delay: 2.3, gold: true },
  { x: 31, y: 14, size: 1, duration: 8.0, delay: 0.8 },
  { x: 43, y: 9, size: 1.5, duration: 6.8, delay: 1.9 },
  { x: 54, y: 5, size: 1, duration: 5.9, delay: 0.5 },
  { x: 67, y: 12, size: 2, duration: 7.4, delay: 2.8, gold: true },
  { x: 78, y: 7, size: 1.5, duration: 6.3, delay: 1.4 },
  { x: 89, y: 16, size: 1, duration: 7.8, delay: 0.3 },
  { x: 94, y: 27, size: 1.5, duration: 6.5, delay: 2.1 },
  { x: 8, y: 34, size: 1, duration: 7.0, delay: 1.6 },
  { x: 19, y: 42, size: 1.5, duration: 5.8, delay: 3.0, gold: true },
  { x: 36, y: 31, size: 1, duration: 8.4, delay: 0.9 },
  { x: 61, y: 29, size: 1.5, duration: 6.6, delay: 2.5 },
  { x: 75, y: 38, size: 1, duration: 7.5, delay: 1.2 },
  { x: 86, y: 45, size: 2, duration: 6.2, delay: 0.4, gold: true },
  { x: 12, y: 62, size: 1.5, duration: 7.1, delay: 2.0 },
  { x: 29, y: 58, size: 1, duration: 6.4, delay: 0.7 },
  { x: 48, y: 66, size: 1.5, duration: 8.2, delay: 1.8 },
  { x: 71, y: 61, size: 1, duration: 5.7, delay: 2.9 },
  { x: 91, y: 72, size: 1.5, duration: 6.9, delay: 1.0 },
  { x: 17, y: 84, size: 1, duration: 7.6, delay: 2.4 },
  { x: 41, y: 88, size: 1.5, duration: 6.0, delay: 0.6, gold: true },
  { x: 64, y: 82, size: 1, duration: 7.9, delay: 1.5 },
  { x: 83, y: 91, size: 1.5, duration: 6.7, delay: 2.2 },
];

export function NightSky() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="star-dot absolute rounded-full"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor: star.gold ? "#F4C95D" : "#F4EFE6",
            // @ts-expect-error CSS custom properties for star twinkle
            "--twinkle-duration": `${star.duration}s`,
            "--twinkle-delay": `${star.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
