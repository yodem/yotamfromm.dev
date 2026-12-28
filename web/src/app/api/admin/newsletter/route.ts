import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { appSecret, isMailConfigured } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { getMailer, isMailLive } from "@/lib/email";
import { json, notConfigured, unavailable } from "@/lib/http";
import { getPublished } from "@/lib/items";
import { newsletterSecret } from "@/lib/newsletter/config";
import { activatePending } from "@/lib/newsletter/service";
import { runDigest } from "@/lib/newsletter/digest";
import { getDigestSender } from "@/lib/newsletter/sender";
import { getNewsletterStore } from "@/lib/newsletter/store";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const back = (done: string, extra: Record<string, number> = {}) => {
  const qs = Object.entries(extra)
    .map(([k, v]) => `&${k}=${Math.min(Math.max(Math.trunc(v) || 0, 0), 999_999)}`)
    .join("");
  return new Response(null, { status: 303, headers: { location: `/admin/newsletter/?done=${done}${qs}`, "cache-control": "no-store" } });
};

/**
 * Newsletter admin actions (HTML form post): pause, resume, send, activate-pending (activates and welcomes the next 25 eligible pending subscribers per click; needs NEWSLETTER_LIVE=1). authorize → csrf → validate → act.
 * "send" exists only with RESEND_API_KEY (the stub never sends from here) and goes through runDigest, so the
 * pause, the empty-week rule and the once-per-ISO-week claim apply to it exactly as to the cron.
 */
export async function POST(req: Request) {
  const admin = await requireAdminApi(); // 401 signed out, 403 not the allowlisted admin
  if (admin instanceof Response) return admin;
  const secret = appSecret();
  if (!secret) return notConfigured();
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  if (!verifyCsrfToken(secret, admin.user.uid, String(form.get("csrf") ?? ""))) return json({ error: "csrf" }, 403);
  const intent = String(form.get("intent") ?? "");
  if (intent !== "pause" && intent !== "resume" && intent !== "send" && intent !== "activate-pending") return json({ error: "invalid" }, 400);
  if (intent === "activate-pending" && !isMailLive()) return json({ error: "not_live" }, 409);
  if ((intent === "send" || intent === "activate-pending") && !isMailConfigured()) return json({ error: "mail_not_configured" }, 409);

  let store;
  try {
    store = await getNewsletterStore();
  } catch {
    return unavailable();
  }
  if (!store) return notConfigured();
  try {
    if (intent === "pause" || intent === "resume") {
      await store.setPaused(intent === "pause");
      return back(intent === "pause" ? "paused" : "resumed");
    }
    if (intent === "activate-pending") {
      const mailer = getMailer();
      const unsubSecret = newsletterSecret();
      if (!mailer || !unsubSecret) return json({ error: "mail_not_configured" }, 409);
      const r = await activatePending({ store, mailer, baseUrl: siteUrl(), secret: unsubSecret });
      console.info(`newsletter activate-pending (admin): ${r.activated} activated, ${r.welcomed} welcomed, ${r.remaining} left`);
      return back("activated", { n: r.activated, w: r.welcomed, left: r.remaining });
    }
    const unsubSecret = newsletterSecret();
    const baseUrl = siteUrl();
    const sender = unsubSecret ? getDigestSender({ secret: unsubSecret, baseUrl }) : null;
    if (!sender) return notConfigured();
    const outcome = await runDigest({ store, sender, items: getPublished(), now: new Date(), baseUrl });
    console.info(`digest ${outcome.week} (admin): ${outcome.reason}, ${outcome.sent} sent`);
    return back(outcome.reason);
  } catch {
    return unavailable();
  }
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
