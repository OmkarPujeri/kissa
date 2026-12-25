import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Kissa — Turn any book, PDF, or chapter into a full-cast audiobook in 4 languages, and talk back without spoilers.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const markBytes = await readFile(join(process.cwd(), "public/kissa-mark.png"));
  const markSrc = `data:image/png;base64,${markBytes.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 82% 18%, rgba(244, 201, 93, 0.22), transparent 46%), radial-gradient(circle at 18% 88%, rgba(96, 165, 250, 0.16), transparent 45%), #08111E",
          color: "#F4EFE6",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img
              src={markSrc}
              alt="Kissa logo"
              width={64}
              height={64}
              style={{ borderRadius: 16 }}
            />
            <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: "-0.03em" }}>
              kissa
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(244, 201, 93, 0.35)",
              background: "rgba(244, 201, 93, 0.1)",
              color: "#F4C95D",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            Powered by Sarvam AI
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 960 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#F4EFE6",
            }}
          >
            Full-cast audiobooks you can actually talk to.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#A9B5C7",
            }}
          >
            Turn any PDF, book page, or chapter into multi-voice performances in English, Hindi,
            Hinglish, and Marathi — with spoiler-free voice Q&A and Memory Cards.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {["English", "Hindi", "Marathi", "Hinglish"].map((lang) => (
              <div
                key={lang}
                style={{
                  display: "flex",
                  padding: "10px 20px",
                  borderRadius: 999,
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  background: "rgba(17, 29, 48, 0.85)",
                  fontSize: 20,
                  color: "#E2E8F0",
                }}
              >
                {lang}
              </div>
            ))}
          </div>

          <div style={{ fontSize: 22, color: "#F4C95D", fontWeight: 600 }}>
            kissa-sarvam.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
