/**
 * Generates cohesive typographic clothbound SVG book covers for every book in CATALOG.
 * One consistent literary-press grid across all 13 titles, harmonized with Kissa's palette.
 *
 * Usage: npx tsx scripts/generate-covers.ts
 */
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

interface CoverSpec {
  slug: string;
  series: string;
  titleLines: string[];
  nativeSubtitle?: string;
  author: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  ink: string;
  motif: string;
}

const COVERS: CoverSpec[] = [
  {
    slug: "alice-wonderland",
    series: "ENGLISH CLASSIC · EXCERPT",
    titleLines: ["Alice's Adventures", "in Wonderland"],
    author: "LEWIS CARROLL",
    bgTop: "#13294B",
    bgBottom: "#0A172B",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Pocket watch + keyhole motif
    motif: `
      <circle cx="200" cy="218" r="46" fill="none" stroke="#F4C95D" stroke-width="1.8" opacity="0.9"/>
      <circle cx="200" cy="218" r="36" fill="none" stroke="#F4C95D" stroke-width="0.9" stroke-dasharray="3 4" opacity="0.7"/>
      <rect x="193" y="160" width="14" height="10" rx="2" fill="none" stroke="#F4C95D" stroke-width="1.6"/>
      <circle cx="200" cy="154" r="7" fill="none" stroke="#F4C95D" stroke-width="1.5"/>
      <line x1="200" y1="218" x2="200" y2="194" stroke="#F4C95D" stroke-width="2" stroke-linecap="round"/>
      <line x1="200" y1="218" x2="220" y2="228" stroke="#F4C95D" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="200" cy="218" r="3.5" fill="#F4C95D"/>
    `,
  },
  {
    slug: "lion-and-rabbit",
    series: "PANCHATANTRA · ADAPTATION",
    titleLines: ["The Lion &", "the Rabbit"],
    nativeSubtitle: "पंचतंत्र",
    author: "AFTER VISHNU SHARMA",
    bgTop: "#4B2316",
    bgBottom: "#230F09",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Concentric stone well & reflection ripples
    motif: `
      <circle cx="200" cy="218" r="48" fill="none" stroke="#F4C95D" stroke-width="1.6" opacity="0.85"/>
      <circle cx="200" cy="218" r="34" fill="none" stroke="#F4C95D" stroke-width="1.1" opacity="0.65"/>
      <circle cx="200" cy="218" r="20" fill="none" stroke="#F4C95D" stroke-width="1.1" opacity="0.5"/>
      <path d="M168 218 Q200 198 232 218 Q200 238 168 218 Z" fill="none" stroke="#F4C95D" stroke-width="1.5"/>
      <circle cx="200" cy="218" r="4.5" fill="#F4C95D"/>
    `,
  },
  {
    slug: "jungle-book",
    series: "ENGLISH CLASSIC · EXCERPT",
    titleLines: ["The Jungle Book", "Mowgli's Brothers"],
    author: "RUDYARD KIPLING",
    bgTop: "#14352A",
    bgBottom: "#091B15",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Botanical fern frond & crescent moon
    motif: `
      <line x1="200" y1="166" x2="200" y2="270" stroke="#F4C95D" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M200 184 Q174 176 164 190 Q180 196 200 194" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M200 184 Q226 176 236 190 Q220 196 200 194" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M200 208 Q168 200 156 218 Q176 226 200 222" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M200 208 Q232 200 244 218 Q224 226 200 222" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M200 234 Q174 228 164 244 Q182 250 200 246" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M200 234 Q226 228 236 244 Q218 250 200 246" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <circle cx="200" cy="156" r="5" fill="#F4C95D"/>
    `,
  },
  {
    slug: "shyamchi-aai",
    series: "MARATHI CLASSIC · ADAPTED",
    titleLines: ["Shyamchi Aai"],
    nativeSubtitle: "श्यामची आई",
    author: "SANE GURUJI",
    bgTop: "#4A2229",
    bgBottom: "#230E12",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Warm traditional oil diya flame
    motif: `
      <path d="M200 166 C214 186 216 202 200 214 C184 202 186 186 200 166 Z" fill="#F4C95D" opacity="0.92"/>
      <path d="M200 178 C207 190 208 200 200 208 C192 200 193 190 200 178 Z" fill="#4A2229" opacity="0.55"/>
      <path d="M156 226 Q200 264 244 226 Z" fill="none" stroke="#F4C95D" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="172" y1="254" x2="228" y2="254" stroke="#F4C95D" stroke-width="1.4" opacity="0.7"/>
      <circle cx="200" cy="196" r="52" fill="none" stroke="#F4C95D" stroke-width="0.8" stroke-dasharray="2 5" opacity="0.5"/>
    `,
  },
  {
    slug: "idgah",
    series: "HINDI CLASSIC · ADAPTED",
    titleLines: ["Idgah"],
    nativeSubtitle: "ईदगाह",
    author: "MUNSHI PREMCHAND",
    bgTop: "#13323C",
    bgBottom: "#081920",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Eid crescent moon & lantern arch
    motif: `
      <path d="M160 258 L160 212 Q160 170 200 158 Q240 170 240 212 L240 258" fill="none" stroke="#F4C95D" stroke-width="1.6" opacity="0.85"/>
      <path d="M206 186 A22 22 0 1 0 222 222 A17 17 0 1 1 206 186 Z" fill="#F4C95D"/>
      <circle cx="220" cy="194" r="2.6" fill="#F4C95D"/>
      <line x1="150" y1="258" x2="250" y2="258" stroke="#F4C95D" stroke-width="1.4" opacity="0.75"/>
    `,
  },
  {
    slug: "panch-parmeshwar",
    series: "HINDI CLASSIC · ADAPTED",
    titleLines: ["Panch", "Parmeshwar"],
    nativeSubtitle: "पंच परमेश्वर",
    author: "MUNSHI PREMCHAND",
    bgTop: "#3B2B17",
    bgBottom: "#1C140A",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Balanced scales of justice under a village banyan arch
    motif: `
      <line x1="200" y1="166" x2="200" y2="256" stroke="#F4C95D" stroke-width="1.8"/>
      <line x1="156" y1="186" x2="244" y2="186" stroke="#F4C95D" stroke-width="1.8"/>
      <path d="M156 186 L142 222 L170 222 Z" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M244 186 L230 222 L258 222 Z" fill="none" stroke="#F4C95D" stroke-width="1.3"/>
      <path d="M138 222 Q156 234 174 222" fill="none" stroke="#F4C95D" stroke-width="1.5"/>
      <path d="M226 222 Q244 234 262 222" fill="none" stroke="#F4C95D" stroke-width="1.5"/>
      <line x1="176" y1="256" x2="224" y2="256" stroke="#F4C95D" stroke-width="1.8"/>
      <circle cx="200" cy="176" r="4" fill="#F4C95D"/>
    `,
  },
  {
    slug: "usne-kaha-tha",
    series: "HINDI CLASSIC · ADAPTED",
    titleLines: ["Usne Kaha Tha"],
    nativeSubtitle: "उसने कहा था",
    author: "CHANDRADHAR SHARMA GULERI",
    bgTop: "#27223B",
    bgBottom: "#12101E",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Wax-sealed letter from the front
    motif: `
      <rect x="148" y="182" width="104" height="70" rx="3" fill="none" stroke="#F4C95D" stroke-width="1.7"/>
      <path d="M148 184 L200 222 L252 184" fill="none" stroke="#F4C95D" stroke-width="1.5"/>
      <path d="M148 250 L184 218 M252 250 L216 218" stroke="#F4C95D" stroke-width="1.1" opacity="0.65"/>
      <circle cx="200" cy="222" r="10" fill="#27223B" stroke="#F4C95D" stroke-width="1.6"/>
      <circle cx="200" cy="222" r="4" fill="#F4C95D"/>
    `,
  },
  {
    slug: "tenali-rama",
    series: "HINGLISH · FOLK ADAPTATION",
    titleLines: ["Tenali Rama &", "the Brinjal Curry"],
    nativeSubtitle: "तेनाली रामन",
    author: "FOLK RETELLING",
    bgTop: "#331D40",
    bgBottom: "#180D20",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Royal court crown & lotus crest
    motif: `
      <path d="M154 236 L166 186 L186 208 L200 174 L214 208 L234 186 L246 236 Z" fill="none" stroke="#F4C95D" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="154" y1="246" x2="246" y2="246" stroke="#F4C95D" stroke-width="1.6"/>
      <circle cx="200" cy="168" r="3.5" fill="#F4C95D"/>
      <circle cx="166" cy="180" r="2.8" fill="#F4C95D"/>
      <circle cx="234" cy="180" r="2.8" fill="#F4C95D"/>
    `,
  },
  {
    slug: "sherlock-bohemia",
    series: "HINGLISH · ADAPTATION",
    titleLines: ["A Scandal", "in Bohemia"],
    author: "AFTER ARTHUR CONAN DOYLE",
    bgTop: "#1C2434",
    bgBottom: "#0C101A",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Magnifying lens & framed photograph silhouette
    motif: `
      <rect x="166" y="176" width="54" height="68" rx="2" fill="none" stroke="#F4C95D" stroke-width="1.2" opacity="0.6"/>
      <circle cx="206" cy="212" r="30" fill="#1C2434" stroke="#F4C95D" stroke-width="2"/>
      <circle cx="206" cy="212" r="22" fill="none" stroke="#F4C95D" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.7"/>
      <line x1="227" y1="234" x2="250" y2="258" stroke="#F4C95D" stroke-width="3.2" stroke-linecap="round"/>
    `,
  },
  {
    slug: "hound-baskervilles",
    series: "MYSTERY · ADAPTED EXCERPT",
    titleLines: ["The Hound of", "the Baskervilles"],
    author: "ARTHUR CONAN DOYLE",
    bgTop: "#1B2A2C",
    bgBottom: "#0B1314",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Moorland fog lines & full moon
    motif: `
      <circle cx="200" cy="198" r="34" fill="none" stroke="#F4C95D" stroke-width="1.6"/>
      <circle cx="200" cy="198" r="24" fill="#F4C95D" opacity="0.14"/>
      <line x1="146" y1="222" x2="254" y2="222" stroke="#F4C95D" stroke-width="1.4" opacity="0.85"/>
      <line x1="158" y1="234" x2="242" y2="234" stroke="#F4C95D" stroke-width="1.2" opacity="0.65"/>
      <line x1="170" y1="246" x2="230" y2="246" stroke="#F4C95D" stroke-width="1" opacity="0.5"/>
      <path d="M188 198 L200 182 L212 198 L200 214 Z" fill="none" stroke="#F4C95D" stroke-width="1.4"/>
    `,
  },
  {
    slug: "pride-and-prejudice",
    series: "ENGLISH CLASSIC · EXCERPT",
    titleLines: ["Pride and", "Prejudice"],
    author: "JANE AUSTEN",
    bgTop: "#3B2231",
    bgBottom: "#1B0F16",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Regency Georgian fan / pediment motif
    motif: `
      <path d="M148 238 A52 52 0 0 1 252 238 Z" fill="none" stroke="#F4C95D" stroke-width="1.7"/>
      <line x1="200" y1="238" x2="200" y2="186" stroke="#F4C95D" stroke-width="1.1"/>
      <line x1="200" y1="238" x2="174" y2="194" stroke="#F4C95D" stroke-width="1.1"/>
      <line x1="200" y1="238" x2="226" y2="194" stroke="#F4C95D" stroke-width="1.1"/>
      <line x1="200" y1="238" x2="156" y2="212" stroke="#F4C95D" stroke-width="1.1"/>
      <line x1="200" y1="238" x2="244" y2="212" stroke="#F4C95D" stroke-width="1.1"/>
      <circle cx="200" cy="238" r="5" fill="#F4C95D"/>
      <line x1="148" y1="250" x2="252" y2="250" stroke="#F4C95D" stroke-width="1.1" opacity="0.6"/>
    `,
  },
  {
    slug: "self-reliance",
    series: "ESSAY · PUBLIC DOMAIN",
    titleLines: ["Self-Reliance"],
    author: "RALPH WALDO EMERSON",
    bgTop: "#1F2E3D",
    bgBottom: "#0E161E",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Compass star ("every heart vibrates to that iron string")
    motif: `
      <circle cx="200" cy="214" r="44" fill="none" stroke="#F4C95D" stroke-width="1.4" opacity="0.8"/>
      <polygon points="200,164 209,205 250,214 209,223 200,264 191,223 150,214 191,205" fill="none" stroke="#F4C95D" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="200" cy="214" r="5" fill="#F4C95D"/>
    `,
  },
  {
    slug: "mystery",
    series: "KISSA ORIGINAL · SPOILER LOCK",
    titleLines: ["The Case of the", "Cold Copper Dish"],
    author: "KISSA ORIGINAL",
    bgTop: "#15253F",
    bgBottom: "#09111F",
    accent: "#F4C95D",
    ink: "#F6F0E4",
    // Blue Lantern & copper cloche motif
    motif: `
      <path d="M160 232 A40 40 0 0 1 240 232 Z" fill="none" stroke="#F4C95D" stroke-width="1.8"/>
      <line x1="148" y1="238" x2="252" y2="238" stroke="#F4C95D" stroke-width="2" stroke-linecap="round"/>
      <circle cx="200" cy="186" r="5" fill="none" stroke="#F4C95D" stroke-width="1.6"/>
      <path d="M188 170 Q200 156 212 170" fill="none" stroke="#F4C95D" stroke-width="1.3" opacity="0.7"/>
      <circle cx="200" cy="214" r="3" fill="#F4C95D"/>
    `,
  },
];

function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderCoverSvg(spec: CoverSpec): string {
  const titleFontSize = spec.titleLines.length === 1 ? 36 : 31;
  const titleBaseY = spec.nativeSubtitle ? 344 : 366;
  const titleSvg = spec.titleLines
    .map(
      (line, idx) =>
        `<text x="206" y="${titleBaseY + idx * (titleFontSize + 7)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${titleFontSize}" font-weight="400" letter-spacing="-0.3" fill="${spec.ink}">${escapeXml(line)}</text>`,
    )
    .join("\n  ");

  const nativeY = titleBaseY + spec.titleLines.length * (titleFontSize + 7) + 12;
  const nativeSvg = spec.nativeSubtitle
    ? `<text x="206" y="${nativeY}" text-anchor="middle" font-family="'Tiro Devanagari Hindi', 'Noto Serif Devanagari', Georgia, serif" font-size="21" fill="${spec.accent}" opacity="0.92">${escapeXml(spec.nativeSubtitle)}</text>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" role="img" aria-label="${escapeXml(spec.titleLines.join(" "))} by ${escapeXml(spec.author)}">
  <defs>
    <linearGradient id="bg-${spec.slug}" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${spec.bgTop}"/>
      <stop offset="100%" stop-color="${spec.bgBottom}"/>
    </linearGradient>
    <linearGradient id="spine-${spec.slug}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.38"/>
      <stop offset="4%" stop-color="#ffffff" stop-opacity="0.14"/>
      <stop offset="9%" stop-color="#000000" stop-opacity="0.14"/>
      <stop offset="14%" stop-color="#000000" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glow-${spec.slug}" cx="50%" cy="35%" r="55%">
      <stop offset="0%" stop-color="${spec.accent}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${spec.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Clothbound base -->
  <rect width="400" height="600" fill="url(#bg-${spec.slug})"/>
  <rect width="400" height="600" fill="url(#glow-${spec.slug})"/>
  <rect width="400" height="600" fill="url(#spine-${spec.slug})"/>

  <!-- Outer & inner literary-press rules -->
  <rect x="26" y="22" width="352" height="556" rx="3" fill="none" stroke="${spec.accent}" stroke-width="1" opacity="0.42"/>
  <rect x="33" y="29" width="338" height="542" rx="2" fill="none" stroke="${spec.accent}" stroke-width="0.6" opacity="0.24"/>

  <!-- Corner ornaments -->
  <circle cx="33" cy="29" r="2.2" fill="${spec.accent}" opacity="0.7"/>
  <circle cx="371" cy="29" r="2.2" fill="${spec.accent}" opacity="0.7"/>
  <circle cx="33" cy="571" r="2.2" fill="${spec.accent}" opacity="0.7"/>
  <circle cx="371" cy="571" r="2.2" fill="${spec.accent}" opacity="0.7"/>

  <!-- Top series header -->
  <text x="206" y="64" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="600" letter-spacing="2.2" fill="${spec.accent}" opacity="0.88">${escapeXml(spec.series)}</text>
  <line x1="78" y1="82" x2="334" y2="82" stroke="${spec.accent}" stroke-width="0.8" opacity="0.35"/>

  <!-- Emblem centerpiece -->
  <g transform="translate(6, 0)">
    ${spec.motif.trim()}
  </g>

  <!-- Divider above title -->
  <line x1="126" y1="300" x2="286" y2="300" stroke="${spec.accent}" stroke-width="0.9" opacity="0.45"/>
  <circle cx="206" cy="300" r="2.5" fill="${spec.accent}" opacity="0.85"/>

  <!-- Title & optional native script subtitle -->
  ${titleSvg}
  ${nativeSvg}

  <!-- Bottom author colophon -->
  <line x1="78" y1="506" x2="334" y2="506" stroke="${spec.accent}" stroke-width="0.8" opacity="0.35"/>
  <text x="206" y="534" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="500" letter-spacing="2" fill="${spec.ink}" opacity="0.82">${escapeXml(spec.author)}</text>
  <text x="206" y="556" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-style="italic" fill="${spec.accent}" opacity="0.65">kissa library</text>
</svg>
`;
}

async function main() {
  const outDir = join(process.cwd(), "public", "covers");
  await mkdir(outDir, { recursive: true });

  // Remove old mismatched third-party .jpg covers so no stale assets remain
  const existing = await readdir(outDir);
  for (const file of existing) {
    if (file.endsWith(".jpg") || file.endsWith(".jpeg") || file.endsWith(".png")) {
      await unlink(join(outDir, file));
    }
  }

  for (const spec of COVERS) {
    const svg = renderCoverSvg(spec);
    await writeFile(join(outDir, `${spec.slug}.svg`), svg, "utf8");
  }

  console.log(`Generated ${COVERS.length} consistent typographic SVG covers in public/covers/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
