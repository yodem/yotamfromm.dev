// GA4 Data API (E4/E5): read-only page views per item, over the REST endpoint
//   POST https://analyticsdata.googleapis.com/v1beta/properties/{id}:runReport
// The access token comes from ga4-token.ts (google-auth-library with the service account from GA4_SA_KEY_B64 on
// Vercel, or the file at GOOGLE_APPLICATION_CREDENTIALS locally). This module never decodes the key: everything here
// takes the token and the fetch as arguments, so the tests run on fixtures with no credentials and no network.
import type { Item, Mode } from "../schema";
import { itemPath } from "../routes";
import type { Range } from "./types";

export const GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
export const GA4_ENDPOINT = "https://analyticsdata.googleapis.com/v1beta";

/** GA4 property ids are numeric. Anything else is treated as unset (it would end up in the request URL). */
export function ga4PropertyId(env: NodeJS.ProcessEnv = process.env): string | null {
  const id = env.GA4_PROPERTY_ID?.trim();
  return id && /^\d{1,20}$/.test(id) ? id : null;
}

/** Live GA4 needs the property id and a service-account key: GA4_SA_KEY_B64 or a credentials path (neither read here). */
export function isGa4Configured(env: NodeJS.ProcessEnv = process.env): boolean {
  return ga4PropertyId(env) != null && (Boolean(env.GA4_SA_KEY_B64?.trim()) || Boolean(env.GOOGLE_APPLICATION_CREDENTIALS));
}

export const GA4_START: Record<Range, string> = { week: "7daysAgo", month: "30daysAgo" };

export function runReportBody(range: Range, limit = 250) {
  return {
    dateRanges: [{ startDate: GA4_START[range], endDate: "today" }],
    dimensions: [{ name: "pagePath" }],
    metrics: [{ name: "screenPageViews" }],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: String(limit),
  };
}

interface RunReportResponse {
  rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
}

/** pagePath → views, as GA4 returns them (paths may repeat with and without a trailing slash or a query). */
export async function runPageViewsReport(opts: {
  propertyId: string;
  range: Range;
  token: string;
  fetchFn?: typeof fetch;
}): Promise<{ path: string; views: number }[]> {
  const f = opts.fetchFn ?? fetch;
  const res = await f(`${GA4_ENDPOINT}/properties/${opts.propertyId}:runReport`, {
    method: "POST",
    headers: { authorization: `Bearer ${opts.token}`, "content-type": "application/json" },
    body: JSON.stringify(runReportBody(opts.range)),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`ga4 runReport ${res.status}`);
  const data = (await res.json()) as RunReportResponse;
  return (data.rows ?? []).map((r) => ({
    path: String(r.dimensionValues?.[0]?.value ?? ""),
    views: Number(r.metricValues?.[0]?.value ?? 0) || 0,
  }));
}

/** "/together/posts/x" and "/together/posts/x/?utm=..." both map to "/together/posts/x/". */
export function canonicalPath(p: string): string {
  let path = p.split(/[?#]/)[0] ?? "";
  try {
    path = decodeURI(path);
  } catch {
    /* keep as typed */
  }
  if (!path.startsWith("/")) path = `/${path}`;
  return path.endsWith("/") ? path : `${path}/`;
}

/**
 * GA4 rows → views per "mode/slug", only for published items (an unknown or draft path drops out). Rows that land on
 * the same item are summed.
 */
export function mapGa4ToItems(rows: { path: string; views: number }[], items: Pick<Item, "mode" | "type" | "slug">[]): Map<string, number> {
  const byPath = new Map<string, { mode: Mode; slug: string }>();
  for (const i of items) byPath.set(itemPath(i), { mode: i.mode, slug: i.slug });
  const out = new Map<string, number>();
  for (const r of rows) {
    const hit = byPath.get(canonicalPath(r.path));
    if (!hit) continue;
    const key = `${hit.mode}/${hit.slug}`;
    out.set(key, (out.get(key) ?? 0) + r.views);
  }
  return out;
}

export type Ga4Fetch = (range: Range) => Promise<Map<string, number>>;

/** The live GA4 reader for this deployment, or null when not configured. */
export function liveGa4(items: Pick<Item, "mode" | "type" | "slug">[], fetchFn?: typeof fetch): Ga4Fetch | null {
  const propertyId = ga4PropertyId();
  if (!propertyId || !isGa4Configured()) return null;
  return async (range) => {
    const { ga4AccessToken } = await import("./ga4-token");
    const token = await ga4AccessToken();
    return mapGa4ToItems(await runPageViewsReport({ propertyId, range, token, fetchFn }), items);
  };
}
