// Vercel Web Analytics, read server-side from the Web Analytics query API (YOT-258).
// Shows every visit (GA4 only counts visitors who accepted the cookie notice). Server code only: it reads a token.
//   off     no VERCEL_ANALYTICS_TOKEN
//   error   any failure (network, timeout, non-2xx, unexpected body); never cached, never carries the token
//   ok      visitors and page views for 7 and 30 days, plus the top 10 paths
const API = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";
const TEAM_ID = "team_20a3qwCFNJPzoaBMmjET0ycC";
const PROJECT_ID = "prj_oas3qwtrbOCjUJsYm0TZjgOXnXJI";
const TIMEOUT_MS = 5000;
export const TOP_PATHS = 10;

export interface VercelTotals {
  visitors: number;
  pageviews: number;
}
export interface VercelPath extends VercelTotals {
  path: string;
}
export type VercelAnalytics =
  | { status: "off" }
  | { status: "error" }
  | { status: "ok"; week: VercelTotals; month: VercelTotals; topPaths: VercelPath[] };

type Row = { timestamp?: string; requestPath?: string; visitors: number; pageviews: number };

/** A failure with a controlled category: the only thing that is ever logged. */
class AnalyticsError extends Error {
  constructor(
    readonly category: "timeout" | "http" | "network" | "shape",
    readonly status?: number,
  ) {
    super(category);
  }
}

const metric = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;

function validRow(r: unknown, by: string): r is Row {
  if (typeof r !== "object" || r === null) return false;
  const o = r as Record<string, unknown>;
  if (!metric(o.visitors) || !metric(o.pageviews)) return false;
  return by === "day" ? typeof o.timestamp === "string" : typeof o.requestPath === "string";
}

const day = (d: Date) => d.toISOString().slice(0, 10);

async function query(token: string, params: Record<string, string>, fetchFn: typeof fetch): Promise<Row[]> {
  const url = new URL(API);
  const q = new URLSearchParams({
    teamId: process.env.VERCEL_ANALYTICS_TEAM_ID || TEAM_ID,
    projectId: process.env.VERCEL_ANALYTICS_PROJECT_ID || PROJECT_ID,
    ...params,
  });
  url.search = q.toString();
  let res: Response;
  try {
    res = await fetchFn(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    throw new AnalyticsError(name === "TimeoutError" || name === "AbortError" ? "timeout" : "network");
  }
  if (!res.ok) throw new AnalyticsError("http", res.status);
  let body: { data?: unknown };
  try {
    body = (await res.json()) as { data?: unknown };
  } catch {
    throw new AnalyticsError("shape");
  }
  if (!Array.isArray(body?.data) || !body.data.every((r) => validRow(r, params.by))) throw new AnalyticsError("shape");
  return body.data as Row[];
}

const sum = (rows: Row[]): VercelTotals => ({
  visitors: rows.reduce((a, r) => a + (r.visitors), 0),
  pageviews: rows.reduce((a, r) => a + (r.pageviews), 0),
});

/** Visitors and page views for the last 7 and 30 days (today included) and the top 10 paths of the last 30. */
export async function loadVercelAnalytics(now = new Date(), fetchFn: typeof fetch = fetch): Promise<VercelAnalytics> {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  if (!token) return { status: "off" };
  const until = day(now);
  const since = (days: number) => day(new Date(now.getTime() - (days - 1) * 86_400_000));
  try {
    const [dayRows, pathRows] = await Promise.all([
      query(token, { since: since(30), until, by: "day", limit: "31" }, fetchFn),
      query(token, { since: since(30), until, by: "requestPath", limit: String(TOP_PATHS + 1) }, fetchFn),
    ]);
    const weekStart = since(7);
    const week = sum(dayRows.filter((r) => (r.timestamp ?? "").slice(0, 10) >= weekStart));
    const topPaths = pathRows
      .filter((r) => r.requestPath && r.requestPath !== "Others")
      .slice(0, TOP_PATHS)
      .map((r) => ({ path: r.requestPath as string, visitors: r.visitors, pageviews: r.pageviews }));
    return { status: "ok", week, month: sum(dayRows), topPaths };
  } catch (e) {
    // Category and HTTP status only: an exception message can echo the token (e.g. header validation).
    const cat = e instanceof AnalyticsError ? e.category : "network";
    const status = e instanceof AnalyticsError && e.status ? ` ${e.status}` : "";
    console.error(`vercel analytics: ${cat}${status}`);
    return { status: "error" };
  }
}
