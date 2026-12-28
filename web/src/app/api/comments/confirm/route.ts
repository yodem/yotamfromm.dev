// Confirms an address for reply mail. GET never changes anything (mail scanners open links): it shows a page whose
// button POSTs. The signed, 7-day token is the authorisation, and it is bound to its own comment and that comment's nonce, so it turns on mail for that comment only.
import { appSecret } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { peekConfirmToken, verifyConfirmToken } from "@/lib/comments/tokens";
import { getCommentStore } from "@/lib/comments/store";
import { json, notConfigured, unavailable } from "@/lib/http";
import { plainPage } from "@/lib/newsletter/html";
import { heT } from "@/i18n/he";

export const dynamic = "force-dynamic";

const tokenFrom = (req: Request) => new URL(req.url).searchParams.get("token") ?? "";
const t = () => heT("commentsFlow");

export async function GET(req: Request) {
  const c = t();
  return plainPage(
    c("confirm.title"),
    `<p>${c("confirm.ask")}</p><form method="post" action="/api/comments/confirm/?token=${encodeURIComponent(tokenFrom(req))}"><button type="submit">${c("confirm.button")}</button></form>`,
  );
}

export async function POST(req: Request) {
  if (!commentsEnabled()) return notConfigured();
  const secret = appSecret();
  if (!secret) return notConfigured();
  const c = t();
  const token = tokenFrom(req);
  const id = peekConfirmToken(token, Date.now());
  if (id == null) return plainPage(c("confirm.invalidTitle"), `<p>${c("confirm.invalid")}</p>`, 400);
  try {
    const store = await getCommentStore();
    if (!store) return notConfigured();
    const target = await store.notifyTarget(id);
    const ok = target?.email ? verifyConfirmToken(secret, token, Date.now(), target.notifyNonce) : null;
    if (ok == null || !target?.notifyNonce || !(await store.confirmNotify(id, target.notifyNonce))) {
      return plainPage(c("confirm.invalidTitle"), `<p>${c("confirm.invalid")}</p>`, 400);
    }
  } catch (err) {
    console.error(`comments confirm: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return unavailable();
  }
  if ((req.headers.get("accept") ?? "").includes("application/json")) return json({ confirmed: true });
  return plainPage(c("confirm.doneTitle"), `<p>${c("confirm.done")}</p>`);
}
