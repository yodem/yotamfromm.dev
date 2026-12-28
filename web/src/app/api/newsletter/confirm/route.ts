import { json, notConfigured, unavailable } from "@/lib/http";
import { siteUrl } from "@/lib/site";
import { esc, plainPage } from "@/lib/newsletter/html";
import { newsletterSecret } from "@/lib/newsletter/config";
import { getDigestSender, unsubscribeUrl } from "@/lib/newsletter/sender";
import { confirm } from "@/lib/newsletter/service";
import { getNewsletterStore } from "@/lib/newsletter/store";

export const dynamic = "force-dynamic";

const tokenFrom = (req: Request) => new URL(req.url).searchParams.get("token");
const wantsJson = (req: Request) => (req.headers.get("accept") ?? "").includes("application/json");

/**
 * GET never confirms: mail scanners open links before people do. It answers a page whose button POSTs the token.
 * No CSRF check on POST: the unguessable token is the authorisation, and it can only confirm its own address.
 */
export async function GET(req: Request) {
  const token = tokenFrom(req) ?? "";
  return plainPage(
    "אישור הרשמה לניוזלטר",
    `<p>כדי להתחיל לקבל את הניוזלטר, לחצו על הכפתור.</p>
<form method="post" action="/api/newsletter/confirm/?token=${encodeURIComponent(token)}"><button type="submit">אישור ההרשמה</button></form>`,
  );
}

const RESULT = {
  ok: { status: 200, title: "ההרשמה אושרה", body: "מעכשיו יגיע אליכם עדכון שבועי כשיש תוכן חדש. בכל מייל יש קישור להסרה." },
  used: { status: 409, title: "הקישור כבר שימש", body: "אם כבר אישרתם את ההרשמה, אתם ברשימה ואין צורך לעשות דבר. אחרת, הירשמו שוב מהאתר." },
  expired: { status: 410, title: "הקישור פג תוקף", body: "קישורי אישור תקפים ל-48 שעות. הירשמו שוב מהאתר ותקבלו קישור חדש." },
  unknown: { status: 400, title: "הקישור לא תקין", body: "ייתכן שהקישור הועתק חלקית. פתחו אותו שוב ישירות מהמייל, או הירשמו שוב מהאתר." },
} as const;

export async function POST(req: Request) {
  const secret = newsletterSecret();
  let store;
  try {
    store = await getNewsletterStore();
  } catch {
    return unavailable();
  }
  if (!store || !secret) return notConfigured();
  let result;
  try {
    result = await confirm({ store, sender: getDigestSender({ secret, baseUrl: siteUrl() }), now: new Date() }, tokenFrom(req));
  } catch (err) {
    console.error(`newsletter confirm: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return unavailable();
  }
  const r = RESULT[result.ok ? "ok" : result.reason];
  if (wantsJson(req)) return json(result.ok ? { confirmed: true } : { error: result.reason }, r.status);
  // On success the page also carries the subscriber's own unsubscribe link (the same signed link every mail has),
  // so leaving never depends on a future mail arriving. Only the holder of this confirm token sees it.
  const leave = result.ok
    ? `<p><a href="${esc(unsubscribeUrl(siteUrl(), secret, result.subscriberId))}">הסרה מהרשימה</a></p>`
    : "";
  return plainPage(r.title, `<p>${esc(r.body)}</p>${leave}`, r.status);
}
