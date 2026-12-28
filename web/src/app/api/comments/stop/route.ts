// "Stop" links in reply mail. GET never changes anything: it shows a button page. POST performs the stop, and is also
// what a mail client's one-click List-Unsubscribe-Post sends. The signed token names the scope: "one" stops mail for
// one comment, "all" stops it for every comment by that comment's address and rotates their nonces so old confirm links die.
import { appSecret } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { verifyStopToken } from "@/lib/comments/tokens";
import { getCommentStore } from "@/lib/comments/store";
import { json, notConfigured, unavailable } from "@/lib/http";
import { plainPage } from "@/lib/newsletter/html";
import { heT } from "@/i18n/he";

export const dynamic = "force-dynamic";

const tokenFrom = (req: Request) => new URL(req.url).searchParams.get("token") ?? "";
const t = () => heT("commentsFlow");

export async function GET(req: Request) {
  const c = t();
  const secret = appSecret();
  const v = secret ? verifyStopToken(secret, tokenFrom(req)) : null;
  if (!v) return plainPage(c("stop.invalidTitle"), `<p>${c("stop.invalid")}</p>`, 400);
  return plainPage(
    c("stop.title"),
    `<p>${c(v.scope === "all" ? "stop.askAll" : "stop.askOne")}</p><form method="post" action="/api/comments/stop/?token=${encodeURIComponent(tokenFrom(req))}"><button type="submit">${c("stop.button")}</button></form>`,
  );
}

export async function POST(req: Request) {
  if (!commentsEnabled()) return notConfigured();
  const secret = appSecret();
  if (!secret) return notConfigured();
  const c = t();
  const v = verifyStopToken(secret, tokenFrom(req));
  if (!v) return plainPage(c("stop.invalidTitle"), `<p>${c("stop.invalid")}</p>`, 400);
  try {
    const store = await getCommentStore();
    if (!store) return notConfigured();
    if (v.scope === "one") {
      await store.stopOne(v.commentId);
    } else {
      await store.stopAll(v.commentId);
    }
  } catch (err) {
    console.error(`comments stop: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return unavailable();
  }
  if ((req.headers.get("accept") ?? "").includes("application/json")) return json({ stopped: v.scope });
  return plainPage(c("stop.doneTitle"), `<p>${c(v.scope === "all" ? "stop.doneAll" : "stop.doneOne")}</p>`);
}
