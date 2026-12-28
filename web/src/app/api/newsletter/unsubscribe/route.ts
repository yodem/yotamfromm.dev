import { json, notConfigured, unavailable } from "@/lib/http";
import { siteUrl } from "@/lib/site";
import { esc, plainPage } from "@/lib/newsletter/html";
import { newsletterSecret } from "@/lib/newsletter/config";
import { getDigestSender } from "@/lib/newsletter/sender";
import { unsubscribe } from "@/lib/newsletter/service";
import { getNewsletterStore } from "@/lib/newsletter/store";

export const dynamic = "force-dynamic";

const tokenFrom = (req: Request) => new URL(req.url).searchParams.get("token");

/** GET only shows the button (link scanners must not unsubscribe anyone); the button POSTs. */
export async function GET(req: Request) {
  const token = tokenFrom(req) ?? "";
  return plainPage(
    "הסרה מהניוזלטר",
    `<p>לחצו על הכפתור כדי להפסיק לקבל את הניוזלטר.</p>
<form method="post" action="/api/newsletter/unsubscribe/?token=${encodeURIComponent(token)}"><button type="submit">הסרה מהרשימה</button></form>`,
  );
}

/**
 * RFC 8058 one-click: mail providers POST `List-Unsubscribe=One-Click` to the List-Unsubscribe URL from their own
 * origin, so there is deliberately no same-origin check. The signed token is the authorisation; it only unsubscribes.
 */
export async function POST(req: Request) {
  const secret = newsletterSecret();
  let store;
  try {
    store = await getNewsletterStore();
  } catch {
    return unavailable();
  }
  if (!store || !secret) return notConfigured();
  let ok;
  try {
    ok = await unsubscribe({ store, secret, sender: getDigestSender({ secret, baseUrl: siteUrl() }) }, tokenFrom(req));
  } catch (err) {
    console.error(`newsletter unsubscribe: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return unavailable();
  }
  if ((req.headers.get("accept") ?? "").includes("application/json")) {
    return ok ? json({ unsubscribed: true }) : json({ error: "invalid" }, 400);
  }
  return ok
    ? plainPage("הוסרתם מהרשימה", `<p>${esc("לא יישלחו אליכם עוד עדכונים. אפשר להירשם שוב מהאתר בכל עת.")}</p>`)
    : plainPage("הקישור לא תקין", `<p>${esc("פתחו שוב את קישור ההסרה ישירות מהמייל האחרון שקיבלתם.")}</p>`, 400);
}
