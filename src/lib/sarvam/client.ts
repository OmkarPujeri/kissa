const BASE_URL = "https://api.sarvam.ai";

export class SarvamError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public requestId?: string,
  ) {
    super(message);
    this.name = "SarvamError";
  }
}

function getApiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");
  return key;
}

export function sarvamHeaders(extra?: Record<string, string>): Record<string, string> {
  return { "api-subscription-key": getApiKey(), ...extra };
}

interface SarvamErrorBody {
  error?: { message?: string; code?: string; request_id?: string };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function sarvamFetch(
  path: string,
  init: RequestInit,
  opts: { retries?: number } = {},
): Promise<Response> {
  const retries = opts.retries ?? 3;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE_URL}${path}`, init);

    if (res.ok) return res;

    if (res.status === 429 || res.status === 503) {
      if (attempt < retries) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt;
        await sleep(delay);
        continue;
      }
    }

    let body: SarvamErrorBody = {};
    try {
      body = (await res.json()) as SarvamErrorBody;
    } catch {
      // non-JSON error body
    }
    const message = body.error?.message ?? res.statusText ?? "Unknown error";

    if (res.status === 402) {
      throw new SarvamError(`Sarvam credits are finished (HTTP 402): ${message}`, 402, body.error?.code, body.error?.request_id);
    }

    throw new SarvamError(`Sarvam ${path} failed (HTTP ${res.status}): ${message}`, res.status, body.error?.code, body.error?.request_id);
  }
}
