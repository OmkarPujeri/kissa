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
  const lines: string[] = [`Kissa Memory Card: ${card.storyTitle}`, ""];

  if (card.remembered.length > 0) {
    lines.push("Remembered:");
    for (const item of card.remembered) lines.push(`- ${item}`);
    lines.push("");
  }

  if (card.missed.length > 0) {
    lines.push("To revisit:");
    for (const item of card.missed) lines.push(`- ${item}`);
    lines.push("");
  }

  lines.push("Listened & recalled on Kissa (https://kissa-sarvam.vercel.app)");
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

/**
 * Exports the Memory Card as a warm cotton-paper archival bookplate resting
 * on a deep midnight studio mat — matching the in-app MemoryCard component.
 */
export function downloadMemoryCardPng(card: MemoryCardData): boolean {
  if (typeof document === "undefined") return false;

  const width = 1080;
  const outerPad = 56;
  const cardPadX = 68;
  const cardWidth = width - outerPad * 2;
  const textWidth = cardWidth - cardPadX * 2;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) return false;

  mctx.font = "400 54px Georgia, serif";
  const titleLines = wrapText(mctx, card.storyTitle, textWidth - 180);

  const rememberedItems =
    card.remembered.length > 0
      ? card.remembered
      : ["No points matched yet. Revisit the chapter to lock them in."];
  const missedItems = card.missed;

  mctx.font = "400 28px system-ui, -apple-system, sans-serif";
  const rememberedWrapped = rememberedItems.map((t) => wrapText(mctx, t, textWidth - 34));
  const missedWrapped = missedItems.map((t) => wrapText(mctx, t, textWidth - 34));

  const lineH = 42;
  const itemGap = 18;
  const listHeight = (wrapped: string[][]) =>
    wrapped.reduce((acc, lines, idx) => acc + lines.length * lineH + (idx > 0 ? itemGap : 0), 0);

  const headerH = Math.max(92, titleLines.length * 64 + 24);
  const remSectionH = 52 + listHeight(rememberedWrapped) + 38;
  const missSectionH =
    missedWrapped.length > 0 ? 52 + listHeight(missedWrapped) + 38 : 68;
  const cardHeight = Math.max(700, 68 + headerH + 36 + remSectionH + missSectionH + 92);
  const totalHeight = cardHeight + outerPad * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Warm Readwise editorial paper mat
  ctx.fillStyle = "#F2EFE9";
  ctx.fillRect(0, 0, width, totalHeight);

  // Soft grounded paper shadow
  ctx.save();
  ctx.shadowColor = "rgba(26, 25, 24, 0.14)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, outerPad, outerPad, cardWidth, cardHeight, 24);
  ctx.fillStyle = "#FDFBF7";
  ctx.fill();
  ctx.restore();

  // Crisp hairline card border
  drawRoundedRect(ctx, outerPad, outerPad, cardWidth, cardHeight, 24);
  ctx.strokeStyle = "#E6E2D8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top dark press bar
  ctx.save();
  drawRoundedRect(ctx, outerPad, outerPad, cardWidth, cardHeight, 24);
  ctx.clip();
  ctx.fillStyle = "#1A1918";
  ctx.fillRect(outerPad, outerPad, cardWidth, 8);
  ctx.restore();

  const leftX = outerPad + cardPadX;
  const rightX = outerPad + cardWidth - cardPadX;
  let y = outerPad + 88;

  // Title on left, count + date on right
  const totalPoints = card.remembered.length + card.missed.length;
  if (totalPoints > 0) {
    const stat = `${card.remembered.length}/${totalPoints} recalled`;
    ctx.fillStyle = "#1F5E43";
    ctx.font = "600 22px ui-monospace, SFMono-Regular, Menlo, monospace";
    const sw = ctx.measureText(stat).width;
    ctx.fillText(stat, rightX - sw, y - 6);
  }

  const parsedDate = card.savedAt ? new Date(card.savedAt) : null;
  if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
    const dateStr = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsedDate);
    ctx.fillStyle = "#6E6458";
    ctx.font = "400 21px system-ui, -apple-system, sans-serif";
    const dw = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, rightX - dw, y + 26);
  }

  ctx.fillStyle = "#181512";
  ctx.font = "400 54px Georgia, serif";
  for (const line of titleLines) {
    ctx.fillText(line, leftX, y);
    y += 64;
  }

  // Hairline rule under title
  y += 14;
  ctx.fillStyle = "#DCD3C2";
  ctx.fillRect(leftX, y, textWidth, 2);

  // Remembered section
  y += 48;
  ctx.fillStyle = "#1F5E43";
  ctx.font = "600 21px system-ui, -apple-system, sans-serif";
  ctx.fillText("✓  Remembered", leftX, y);

  y += 44;
  ctx.font = "400 28px system-ui, -apple-system, sans-serif";
  rememberedWrapped.forEach((lines, idx) => {
    if (idx > 0) y += itemGap;
    ctx.fillStyle = "#1F5E43";
    ctx.beginPath();
    ctx.arc(leftX + 7, y - 9, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#221E1A";
    for (const line of lines) {
      ctx.fillText(line, leftX + 28, y);
      y += lineH;
    }
  });

  // Divider
  y += 22;
  ctx.fillStyle = "#E5DDD0";
  ctx.fillRect(leftX, y, textWidth, 2);

  // To revisit section
  y += 48;
  if (missedWrapped.length > 0) {
    ctx.fillStyle = "#9A4D17";
    ctx.font = "600 21px system-ui, -apple-system, sans-serif";
    ctx.fillText("↻  To revisit next time", leftX, y);

    y += 44;
    ctx.font = "400 28px system-ui, -apple-system, sans-serif";
    missedWrapped.forEach((lines, idx) => {
      if (idx > 0) y += itemGap;
      ctx.fillStyle = "#9A4D17";
      ctx.beginPath();
      ctx.arc(leftX + 7, y - 9, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#3B332B";
      for (const line of lines) {
        ctx.fillText(line, leftX + 28, y);
        y += lineH;
      }
    });
  } else {
    ctx.fillStyle = "#1F5E43";
    ctx.font = "500 25px system-ui, -apple-system, sans-serif";
    ctx.fillText("Every key point recalled cleanly.", leftX, y);
  }

  // Footer colophon
  const footerY = outerPad + cardHeight - 48;
  ctx.fillStyle = "#DCD3C2";
  ctx.fillRect(leftX, footerY - 38, textWidth, 2);

  ctx.fillStyle = "#181512";
  ctx.font = "italic 28px Georgia, serif";
  ctx.fillText("kissa", leftX, footerY + 4);

  ctx.fillStyle = "#6E6458";
  ctx.font = "400 20px system-ui, -apple-system, sans-serif";
  const tagline = "kissa-sarvam.vercel.app";
  const tw = ctx.measureText(tagline).width;
  ctx.fillText(tagline, rightX - tw, footerY + 2);

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `kissa-memory-${slugifyTitle(card.storyTitle)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
