import { timingSafeEqual } from "node:crypto";
import { googleAccessToken } from "@/lib/analytics/ga4-token";
import { getPublished } from "@/lib/items";
import { json, notConfigured } from "@/lib/http";
import { cronSecret } from "@/lib/newsletter/config";
import { itemPath, publicRoutes } from "@/lib/routes";
import { GSC_READONLY_SCOPE, inspectUrls } from "@/lib/seo/gsc";
import { changedSince, INDEXNOW_KEY_RE, pingIndexNow } from "@/lib/seo/indexnow";
import { splitReport } from "@/lib/seo/index-report";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
// Up to ~250 s of URL inspections plus the IndexNow ping.
export const maxDuration = 300;

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Constant-time compare; never runs without a secret. */
function authorised(req: Request, secret: string): boolean {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Daily: ping IndexNow for recently changed posts, inspect every public URL in Search Console, log what is not indexed. Nothing is emailed. */
export async function GET(req: Request) {
  const secret = cronSecret();
  if (!secret) return notConfigured();
  if (!authorised(req, secret)) return json({ error: "unauthorized" }, 401);

  const rawSite = process.env.SITE_URL?.trim();
  const gscSite = process.env.GSC_SITE_URL?.trim();
  if (!rawSite || !rawSite.startsWith("https://") || !gscSite) return notConfigured();
  const base = siteUrl();

  let token: string;
  try {
    token = await googleAccessToken(GSC_READONLY_SCOPE);
  } catch {
    return notConfigured();
  }

  const now = new Date();
  const published = getPublished();
  // Grace for "not indexed yet" counts from first publication: an edit must not restart it.
  const liveSince: Record<string, string> = {};
  for (const i of published) liveSince[`${base}${itemPath(i)}`] = i.publishedAt;

  // IndexNow first; whatever it answers, the inspection below still runs.
  const key = process.env.INDEXNOW_KEY?.trim();
  let indexnow: number | "skipped" | "none" = "skipped";
  if (key && INDEXNOW_KEY_RE.test(key)) {
    const changed = changedSince(published, now, 2).map((i) => `${base}${itemPath(i)}`);
    indexnow = changed.length ? (await pingIndexNow(changed, key, base)).status : "none";
  }

  // publicRoutes() already holds "/" (the home page), so no bare origin here: it would inspect the home twice.
  const urls = [...new Set(publicRoutes().map((p) => `${base}${p}`))];
  const outcome = await inspectUrls(urls, token, gscSite);
  const report = splitReport(outcome, liveSince, now);

  const inspected = outcome.results.length;
  const tooManyErrors = report.errors.length * 2 > inspected;

  const summary = {
    inspected,
    notIndexed: report.notIndexed.length,
    // URLs only (no coverage text), capped so one log line stays small.
    notIndexedUrls: report.notIndexed.slice(0, 100).map((p) => p.url),
    errors: report.errors.length,
    uninspected: report.uninspected.length,
    indexnow,
  };
  console.log(`indexing-cron: ${JSON.stringify(summary)}`);
  return json(summary, tooManyErrors ? 502 : 200);
}
