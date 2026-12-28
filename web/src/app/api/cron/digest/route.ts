import { timingSafeEqual } from "node:crypto";
import { getPublished } from "@/lib/items";
import { json, notConfigured, unavailable } from "@/lib/http";
import { siteUrl } from "@/lib/site";
import { cronSecret, newsletterSecret } from "@/lib/newsletter/config";
import { runDigest } from "@/lib/newsletter/digest";
import { getDigestSender } from "@/lib/newsletter/sender";
import { getNewsletterStore } from "@/lib/newsletter/store";

export const dynamic = "force-dynamic";

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Constant-time compare; never runs without a secret. */
function authorised(req: Request, secret: string): boolean {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: Request) {
  const secret = cronSecret();
  if (!secret) return notConfigured();
  if (!authorised(req, secret)) return json({ error: "unauthorized" }, 401);

  const unsubSecret = newsletterSecret();
  let store;
  try {
    store = await getNewsletterStore();
  } catch {
    return unavailable();
  }
  const baseUrl = siteUrl();
  const sender = unsubSecret ? getDigestSender({ secret: unsubSecret, baseUrl }) : null;
  if (!store || !sender) return notConfigured();
  try {
    const outcome = await runDigest({ store, sender, items: getPublished(), now: new Date(), baseUrl });
    console.info(`digest ${outcome.week}: ${outcome.reason}, ${outcome.sent} sent`);
    // A run that delivered to nobody or to only some recipients is a failure the cron dashboard must show; the
    // lease is released, so a retry (or the admin's send-now) resumes with the recipients still missing.
    return json(outcome, outcome.reason === "failed" || outcome.reason === "partial" ? 502 : 200);
  } catch (err) {
    console.error(`digest: failed (${err instanceof Error ? err.name : "unknown"})`);
    return unavailable();
  }
}
