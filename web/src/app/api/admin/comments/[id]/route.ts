import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { json, notConfigured, unavailable } from "@/lib/http";
import { getCommentStore } from "@/lib/comments/store";
import { z } from "zod";

export const dynamic = "force-dynamic";

const body = z.object({ reason: z.string().trim().min(1).max(200) }).strict();

/** Admin removes a comment (soft delete with a reason). authorize -> csrf -> validate -> mutate. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi(); // 401 signed out, 403 not the allowlisted admin
  if (admin instanceof Response) return admin;
  if (!commentsEnabled()) return notConfigured();
  const secret = appSecret();
  if (!secret) return notConfigured();
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  if (!verifyCsrfToken(secret, admin.user.uid, req.headers.get("x-csrf-token"))) return json({ error: "csrf" }, 403);
  const { id } = await ctx.params;
  if (!/^\d{1,9}$/.test(id)) return json({ error: "not_found" }, 404);
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const parsed = body.safeParse(raw);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  let ok: boolean;
  try {
    const store = await getCommentStore();
    if (!store) return notConfigured();
    ok = await store.remove(Number(id), parsed.data.reason, admin.user.uid); // audit: who removed it
  } catch {
    return unavailable();
  }
  return ok ? json({ removed: true }) : json({ error: "not_found" }, 404);
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as POST, otherMethod as PUT, otherMethod as PATCH };
