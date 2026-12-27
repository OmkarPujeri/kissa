import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Kissa — Audiobooks you can talk to. Full-cast audiobooks in 4 languages with spoiler-free voice Q&A and Memory Cards.";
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
          background: "#FAF9F6",
          color: "#1A1918",
          fontFamily: "Georgia, serif",
          borderTop: "8px solid #1A1918",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img
              src={markSrc}
              alt="Kissa logo"
              width={56}
              height={56}
              style={{ borderRadius: 14 }}
            />
            <span style={{ fontSize: 42, fontWeight: 500, letterSpacing: "-0.025em" }}>
              kissa
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid #E6E2D8",
              background: "#F2EFE9",
              color: "#5C5852",
              fontSize: 19,
              fontFamily: "system-ui, sans-serif",
            }}
          >
            Powered by Sarvam AI
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 960 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 500,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
              color: "#1A1918",
            }}
          >
            Audiobooks you can talk to.
          </div>
          <div
            style={{
              fontSize: 27,
              lineHeight: 1.45,
              color: "#5C5852",
              fontFamily: "system-ui, sans-serif",
            }}
          >
            Read along with a full cast. Pause to ask a character a question without spoiling the story.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12, fontFamily: "system-ui, sans-serif" }}>
            {[
              { label: "English", bg: "rgba(253, 230, 138, 0.6)" },
              { label: "Hindi", bg: "rgba(186, 230, 253, 0.6)" },
              { label: "Marathi", bg: "rgba(251, 207, 232, 0.6)" },
              { label: "Hinglish", bg: "rgba(187, 247, 208, 0.6)" },
            ].map((lang) => (
              <div
                key={lang.label}
                style={{
                  display: "flex",
                  padding: "10px 20px",
                  borderRadius: 999,
                  background: lang.bg,
                  fontSize: 19,
                  color: "#1A1918",
                  fontWeight: 500,
                }}
              >
                {lang.label}
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: 20,
              color: "#1A1918",
              fontFamily: "monospace",
            }}
          >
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
