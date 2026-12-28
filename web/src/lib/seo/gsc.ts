// Search Console URL Inspection client. Read-only scope only: the one write scope lives in the one-off script
// scripts/gsc-submit-sitemap.mjs, never under src. The token goes in one header and nowhere else; results carry fixed
// error codes, never Google's response text.

export const GSC_READONLY_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

const INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

export type Inspection =
  | { url: string; verdict: string; coverageState: string; lastCrawlTime: string | null }
  | { url: string; error: "timeout" | "network" | "bad_response" | `http_${number}` };

export interface InspectOutcome {
  results: Inspection[];
  /** URLs never inspected because the time budget ran out. */
  uninspected: string[];
}

export interface InspectOptions {
  concurrency?: number;
  timeoutMs?: number;
  budgetMs?: number;
  fetch?: typeof fetch;
  /** Milliseconds clock, injectable for tests. */
  now?: () => number;
}

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

async function inspectOne(url: string, token: string, siteUrl: string, f: typeof fetch, timeoutMs: number): Promise<Inspection> {
  let res: Response;
  try {
    res = await f(INSPECT_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ inspectionUrl: url, siteUrl }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    return { url, error: e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "network" };
  }
  if (!res.ok) return { url, error: `http_${res.status}` };
  try {
    const body = (await res.json()) as { inspectionResult?: { indexStatusResult?: Record<string, unknown> } };
    const r = body.inspectionResult?.indexStatusResult;
    const verdict = str(r?.verdict);
    if (!r || !verdict) return { url, error: "bad_response" };
    return { url, verdict, coverageState: str(r.coverageState) ?? "", lastCrawlTime: str(r.lastCrawlTime) };
  } catch {
    return { url, error: "bad_response" };
  }
}

/** Inspects every URL with a few in parallel; stops starting new ones once the budget is spent. */
export async function inspectUrls(urls: string[], token: string, siteUrl: string, opts: InspectOptions = {}): Promise<InspectOutcome> {
  const { concurrency = 10, timeoutMs = 20_000, budgetMs = 250_000, fetch: f = fetch, now = Date.now } = opts;
  const deadline = now() + budgetMs;
  const results: Inspection[] = [];
  let next = 0;
  async function worker() {
    while (next < urls.length && now() < deadline) {
      const url = urls[next++];
      // A request is capped by what is left of the budget (at least 1 s).
      results.push(await inspectOne(url, token, siteUrl, f, Math.min(timeoutMs, Math.max(1000, deadline - now()))));
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  return { results, uninspected: urls.slice(next) };
}
