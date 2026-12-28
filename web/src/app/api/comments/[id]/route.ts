import { appSecret } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { json, notConfigured, unavailable } from "@/lib/http";
import { getSession } from "@/lib/session";
import { getCommentStore } from "@/lib/comments/store";

export const dynamic = "force-dynamic";

/** A reader deletes their own comment. Ownership is checked in the query itself (no BOLA). */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!commentsEnabled()) return notConfigured();
  const secret = appSecret();
  let store;
  try {
    store = await getCommentStore();
  } catch {
    return unavailable();
  }
  if (!store || !secret) return notConfigured();
  const session = await getSession();
  if (!session) return json({ error: "unauthenticated" }, 401);
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  if (!verifyCsrfToken(secret, session.user.uid, req.headers.get("x-csrf-token"))) return json({ error: "csrf" }, 403);
  const { id } = await ctx.params;
  if (!/^\d{1,9}$/.test(id)) return json({ error: "not_found" }, 404);
  let ok: boolean;
  try {
    ok = await store.deleteOwn(Number(id), session.user.uid);
  } catch {
    return unavailable();
  }
  return ok ? json({ deleted: true }) : json({ error: "not_found" }, 404);
}
