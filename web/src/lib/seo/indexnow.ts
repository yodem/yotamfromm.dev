// IndexNow (Bing, Yandex and others): the key file is served at /<key>.txt and a bulk POST lists the changed URLs.
// Only a status code leaves this module, never the response body or the key in an error.

/** 8-128 characters of a-z, A-Z, 0-9 and dash, as the IndexNow protocol allows. */
export const INDEXNOW_KEY_RE = /^[a-zA-Z0-9-]{8,128}$/;

const ENDPOINT = "https://api.indexnow.org/indexnow";
const TIMEOUT_MS = 15_000;

const day = (d: Date): string => d.toISOString().slice(0, 10);

/**
 * Items whose updatedAt or publishedAt (date-only, YYYY-MM-DD) falls within the last `days` days, counted in UTC days.
 * A change therefore stays in the window for days+1 daily runs.
 */
export function changedSince<T extends { publishedAt: string; updatedAt?: string }>(items: T[], now: Date, days = 2): T[] {
  const cutoff = day(new Date(now.getTime() - days * 86_400_000));
  return items.filter((i) => (i.updatedAt && i.updatedAt > i.publishedAt ? i.updatedAt : i.publishedAt) >= cutoff);
}

/** One bulk POST. 200 and 202 are success; 429 and 5xx are returned as they are, not retried. 0 means the request failed. */
export async function pingIndexNow(
  urls: string[],
  key: string,
  origin: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ status: number }> {
  const base = origin.replace(/\/+$/, "");
  try {
    const res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(base).host, key, keyLocation: `${base}/${key}.txt`, urlList: urls }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { status: res.status };
  } catch {
    return { status: 0 };
  }
}
