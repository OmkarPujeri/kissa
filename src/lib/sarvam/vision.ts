import { sarvamFetch, sarvamHeaders, SarvamError } from "./client";

// Verified against https://docs.sarvam.ai/doc-ai/parse/overview.md and
// https://docs.sarvam.ai/api-reference/doc-ai/job/parse.md on 25 Dec 2026:
// POST /doc-ai/v1/job/parse returns a job_id, then poll /status and read /results.

const TERMINAL_STATUSES = new Set(["completed", "partially_completed", "failed", "rejected"]);
const MAX_TEXT_CHARS = 48_000;
const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 50_000;
const SKIP_TAGS = new Set(["page-number", "folio", "header", "footer"]);

export interface ExtractDocumentInput {
  file: Blob;
  fileName?: string;
  languageCode?: string;
}

export interface ExtractDocumentResult {
  text: string;
  pages: number;
  truncated: boolean;
  requestId: string | undefined;
}

interface ResultBlock {
  text?: string;
  layout_tag?: string;
  reading_order?: number;
}

interface ResultPage {
  page_num?: number;
  blocks?: ResultBlock[];
}

interface JobStatusResponse {
  status?: string;
  usage?: { pages_total?: number };
  error?: { message?: string };
  documents?: { error?: { message?: string } }[];
}

interface ResultsResponse {
  documents?: { pages?: ResultPage[] }[];
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntity(match: string, code: string): string {
  if (code[0] === "#") {
    const hex = code[1]?.toLowerCase() === "x";
    const n = hex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return Number.isFinite(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
  }
  return ENTITIES[code.toLowerCase()] ?? match;
}

function cleanBlock(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(tr|p|li|h[1-6]|div|table)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, decodeEntity)
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        .replace(/^\s*[-*+]\s+/, "")
        .replace(/^\s*>\s?/, "")
        .replace(/\*\*|__|`|[*_|]/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join("\n")
    .trim();
}

function truncate(text: string): { text: string; truncated: boolean } {
  if (text.length <= MAX_TEXT_CHARS) return { text, truncated: false };
  const slice = text.slice(0, MAX_TEXT_CHARS);
  const lastBreak = Math.max(slice.lastIndexOf(" "), slice.lastIndexOf("\n"));
  const cut = lastBreak > MAX_TEXT_CHARS - 200 ? slice.slice(0, lastBreak) : slice;
  return { text: cut.trim(), truncated: true };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fileNameFor(file: Blob, baseMime: string, provided?: string): string {
  if (provided) return provided;
  if (baseMime === "application/pdf") return "page.pdf";
  if (baseMime === "image/png") return "page.png";
  if (baseMime === "image/webp") return "page.webp";
  return "page.jpg";
}

export async function extractDocumentText({
  file,
  fileName,
  languageCode,
}: ExtractDocumentInput): Promise<ExtractDocumentResult> {
  const baseMime = (file.type || "").split(";")[0].trim().toLowerCase();
  const normalized = baseMime && baseMime !== file.type ? new Blob([file], { type: baseMime }) : file;

  const form = new FormData();
  form.append("file", normalized, fileNameFor(file, baseMime, fileName));
  form.append("output_format", "md");
  form.append("model", "sarvam-vision-v1");
  if (languageCode) form.append("language", languageCode);

  const submitRes = await sarvamFetch("/doc-ai/v1/job/parse", {
    method: "POST",
    headers: sarvamHeaders(),
    body: form,
  });
  const job = (await submitRes.json()) as {
    job_id?: string;
    status?: string;
    request_id?: string;
  };
  if (!job.job_id) {
    throw new SarvamError("Sarvam Document AI returned no job id", 502, undefined, job.request_id);
  }

  let status = job.status ?? "pending";
  let pages = 1;
  const deadline = Date.now() + POLL_TIMEOUT_MS;

  while (!TERMINAL_STATUSES.has(status)) {
    if (Date.now() > deadline) {
      throw new SarvamError("Reading the page took too long", 504);
    }
    await sleep(POLL_INTERVAL_MS);
    const statusRes = await sarvamFetch(
      `/doc-ai/v1/job/${encodeURIComponent(job.job_id)}/status`,
      { method: "GET", headers: sarvamHeaders() },
    );
    const data = (await statusRes.json()) as JobStatusResponse;
    status = data.status ?? status;
    if (typeof data.usage?.pages_total === "number") pages = data.usage.pages_total;
    if (status === "failed" || status === "rejected") {
      const message =
        data.error?.message ?? data.documents?.[0]?.error?.message ?? `Document scan ${status}`;
      throw new SarvamError(message, 502, status);
    }
  }

  const resultsRes = await sarvamFetch(
    `/doc-ai/v1/job/${encodeURIComponent(job.job_id)}/results`,
    { method: "GET", headers: sarvamHeaders() },
  );
  const results = (await resultsRes.json()) as ResultsResponse;

  const pagesList = (results.documents ?? [])
    .flatMap((doc) => doc.pages ?? [])
    .sort((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0));

  const pieces: string[] = [];
  for (const page of pagesList) {
    const blocks = [...(page.blocks ?? [])].sort(
      (a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0),
    );
    for (const block of blocks) {
      if (SKIP_TAGS.has((block.layout_tag ?? "").toLowerCase())) continue;
      const cleaned = cleanBlock(block.text ?? "");
      if (cleaned) pieces.push(cleaned);
    }
  }

  const joined = pieces.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  const { text, truncated } = truncate(joined);

  return {
    text,
    pages: Math.max(pages, pagesList.length, 1),
    truncated,
    requestId: job.request_id,
  };
}
