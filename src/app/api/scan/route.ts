import { NextResponse } from "next/server";
import { toSarvamLanguageCode } from "@/lib/languages";
import {
  checkAndIncrementUsage,
  globalBreakerMessage,
  isLiveFeaturesEnabled,
} from "@/lib/rateLimit";
import { SarvamError } from "@/lib/sarvam/client";
import { extractDocumentText } from "@/lib/sarvam/vision";

export const maxDuration = 60;

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB safety cap
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "page.jpg",
  "image/png": "page.png",
  "image/webp": "page.webp",
  "application/pdf": "page.pdf",
};

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  if (!isLiveFeaturesEnabled()) {
    return errorResponse(
      "Scanning pages is paused right now. Demo stories still play normally.",
      503,
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse("Request must be sent as form data.", 400);
  }

  const entry = formData.get("file");
  const file = entry instanceof Blob && entry.size > 0 ? entry : null;
  if (!file) {
    return errorResponse("Choose a photo or PDF of a book page first.", 400);
  }

  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  const fileName = ALLOWED_TYPES[mime];
  if (!fileName) {
    return errorResponse("Unsupported file type. Use a JPEG, PNG, WebP photo or a PDF.", 400);
  }

  if (file.size > MAX_FILE_BYTES) {
    return errorResponse("That file is too large. Keep pages and PDFs under 10 MB.", 413);
  }

  const rawLanguage = formData.get("language");
  const language =
    rawLanguage === "hi-IN" || rawLanguage === "en-IN" || rawLanguage === "mr-IN"
      ? rawLanguage
      : rawLanguage === "hinglish"
        ? toSarvamLanguageCode("hinglish")
        : undefined;

  const limit = await checkAndIncrementUsage(req, "scan");
  if (!limit.allowed) {
    return errorResponse(
      limit.scope === "global"
        ? globalBreakerMessage("Scanning book pages")
        : `You have reached the daily limit of ${limit.limit} page scans. Try again tomorrow.`,
      limit.scope === "global" ? 503 : 429,
    );
  }

  try {
    const result = await extractDocumentText({ file, fileName, languageCode: language });

    if (!result.text.trim()) {
      return errorResponse(
        "Could not read any text from that page. Try a sharper, well-lit photo or paste the text instead.",
        422,
      );
    }

    return NextResponse.json({
      text: result.text,
      charCount: result.text.length,
      truncated: result.truncated,
      pages: result.pages,
    });
  } catch (err) {
    if (err instanceof SarvamError) {
      if (err.status === 402) {
        return errorResponse(
          "Scanning is paused right now because API credits are finished.",
          402,
        );
      }
      if (err.status === 400) {
        return errorResponse(
          "Sarvam could not read that file. Try a sharper photo of a single page, or paste the text instead.",
          400,
        );
      }
      if (err.status === 413) {
        return errorResponse("That file is too large. Keep pages and PDFs under 10 MB.", 413);
      }
      if (err.status === 429) {
        return errorResponse("Scanning is busy right now. Wait a moment and try again.", 429);
      }
      if (err.status === 503) {
        return errorResponse(
          "Document scanning is temporarily unavailable. Try again in a moment.",
          503,
        );
      }
      if (err.status === 504) {
        return errorResponse(
          "Reading that page took too long. Try a single page or paste the text instead.",
          504,
        );
      }
    }

    console.error("POST /api/scan failed:", err instanceof Error ? err.message : err);
    return errorResponse(
      "Could not read that page right now. Try again or paste the text instead.",
      502,
    );
  }
}
