import type { MemoryCardData } from "./memory";

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "chapter"
  );
}

export function formatMemoryCardText(card: MemoryCardData): string {
  const lines: string[] = [
    `Kissa Memory Card — ${card.storyTitle}`,
    "",
  ];

  if (card.remembered.length > 0) {
    lines.push("What I remembered:");
    for (const item of card.remembered) lines.push(`✓ ${item}`);
    lines.push("");
  }

  if (card.missed.length > 0) {
    lines.push("Worth revisiting:");
    for (const item of card.missed) lines.push(`• ${item}`);
    lines.push("");
  }

  lines.push("Listened & recalled on Kissa — https://kissa-sarvam.vercel.app");
  return lines.join("\n");
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadMemoryCardPng(card: MemoryCardData): boolean {
  if (typeof document === "undefined") return false;

  const width = 1080;
  const padX = 76;
  const contentWidth = width - padX * 2;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) return false;

  // Measure title lines
  mctx.font = "700 52px Georgia, serif";
  const titleLines = wrapText(mctx, card.storyTitle, contentWidth);

  const rememberedItems =
    card.remembered.length > 0
      ? card.remembered
      : ["Revisit the chapter highlights below to lock them in."];
  const missedItems = card.missed;

  mctx.font = "400 28px system-ui, -apple-system, sans-serif";
  const rememberedWrapped = rememberedItems.map((t) => wrapText(mctx, t, contentWidth - 88));
  const missedWrapped = missedItems.map((t) => wrapText(mctx, t, contentWidth - 88));

  const lineHeight = 40;
  const itemGap = 18;

  const calcBoxHeight = (wrapped: string[][]) => {
    const inner = wrapped.reduce((acc, lines, idx) => {
      return acc + lines.length * lineHeight + (idx > 0 ? itemGap : 0);
    }, 0);
    return 76 + inner + 32;
  };

  const remBoxH = calcBoxHeight(rememberedWrapped);
  const missBoxH = missedWrapped.length > 0 ? calcBoxHeight(missedWrapped) : 0;

  const titleHeight = titleLines.length * 64;
  const totalHeight = Math.max(
    860,
    84 + 44 + 28 + titleHeight + 48 + remBoxH + (missBoxH > 0 ? 32 + missBoxH : 64) + 120,
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Dark-stage background with subtle warm gold & cool blue glow
  ctx.fillStyle = "#08111E";
  ctx.fillRect(0, 0, width, totalHeight);

  const goldGlow = ctx.createRadialGradient(width * 0.86, 110, 20, width * 0.86, 110, 480);
  goldGlow.addColorStop(0, "rgba(244, 201, 93, 0.22)");
  goldGlow.addColorStop(1, "rgba(244, 201, 93, 0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, width, totalHeight);

  const blueGlow = ctx.createRadialGradient(width * 0.14, totalHeight - 120, 20, width * 0.14, totalHeight - 120, 440);
  blueGlow.addColorStop(0, "rgba(96, 165, 250, 0.15)");
  blueGlow.addColorStop(1, "rgba(96, 165, 250, 0)");
  ctx.fillStyle = blueGlow;
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer card frame
  drawRoundedRect(ctx, 32, 32, width - 64, totalHeight - 64, 36);
  ctx.strokeStyle = "rgba(244, 239, 230, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header row: MEMORY CARD label + date
  let y = 100;
  ctx.fillStyle = "#F4C95D";
  ctx.font = "600 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("MEMORY CARD", padX, y);

  const parsedDate = card.savedAt ? new Date(card.savedAt) : null;
  if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
    const dateStr = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsedDate);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "500 20px ui-monospace, SFMono-Regular, Menlo, monospace";
    const dw = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, width - padX - dw, y);
  }

  // Story Title
  y += 64;
  ctx.fillStyle = "#F4EFE6";
  ctx.font = "700 52px Georgia, serif";
  for (const line of titleLines) {
    ctx.fillText(line, padX, y);
    y += 64;
  }

  y += 18;

  // Remembered box
  drawRoundedRect(ctx, padX, y, contentWidth, remBoxH, 24);
  ctx.fillStyle = "rgba(45, 212, 191, 0.10)";
  ctx.fill();
  ctx.strokeStyle = "rgba(45, 212, 191, 0.30)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#2DD4BF";
  ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("✓  WHAT YOU REMEMBERED", padX + 32, y + 44);

  let innerY = y + 86;
  ctx.fillStyle = "#F4EFE6";
  ctx.font = "400 28px system-ui, -apple-system, sans-serif";
  rememberedWrapped.forEach((lines, idx) => {
    if (idx > 0) innerY += itemGap;
    ctx.fillStyle = "#2DD4BF";
    ctx.fillText("•", padX + 32, innerY);
    ctx.fillStyle = "#F4EFE6";
    for (const line of lines) {
      ctx.fillText(line, padX + 60, innerY);
      innerY += lineHeight;
    }
  });

  y += remBoxH + 32;

  // Worth revisiting box (or perfect recall badge)
  if (missedWrapped.length > 0) {
    drawRoundedRect(ctx, padX, y, contentWidth, missBoxH, 24);
    ctx.fillStyle = "rgba(244, 201, 93, 0.10)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 201, 93, 0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F4C95D";
    ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("↻  WORTH REVISITING", padX + 32, y + 44);

    let missY = y + 86;
    ctx.font = "400 28px system-ui, -apple-system, sans-serif";
    missedWrapped.forEach((lines, idx) => {
      if (idx > 0) missY += itemGap;
      ctx.fillStyle = "#F4C95D";
      ctx.fillText("•", padX + 32, missY);
      ctx.fillStyle = "#F4EFE6";
      for (const line of lines) {
        ctx.fillText(line, padX + 60, missY);
        missY += lineHeight;
      }
    });
  } else {
    ctx.fillStyle = "#2DD4BF";
    ctx.font = "600 26px system-ui, -apple-system, sans-serif";
    ctx.fillText("★  100% chapter recall — caught every key point.", padX + 8, y + 32);
  }

  // Footer
  const footerY = totalHeight - 74;
  ctx.fillStyle = "rgba(244, 239, 230, 0.12)";
  ctx.fillRect(padX, footerY - 38, contentWidth, 1);

  ctx.fillStyle = "#F4EFE6";
  ctx.font = "700 32px Georgia, serif";
  ctx.fillText("kissa", padX, footerY + 6);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  const tagline = "kissa-sarvam.vercel.app  ·  Powered by Sarvam AI";
  const tw = ctx.measureText(tagline).width;
  ctx.fillText(tagline, width - padX - tw, footerY + 4);

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `kissa-memory-${slugifyTitle(card.storyTitle)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
