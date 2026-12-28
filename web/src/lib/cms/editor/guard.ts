// The checks every CMS editor and Media Library route runs, in this order: the admin allowlist (401/403/503), the
// local editor mode (503 elsewhere), the app secret, the Origin header, then (for mutations) the CSRF token bound to
// the admin's uid. The same order as /api/admin/items.
import { requireAdminApi } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";
import { json, notConfigured } from "@/lib/http";

export interface EditorAccess {
  uid: string;
  secret: string;
  /** True when `token` is this admin's CSRF token. */
  csrfOk: (token: unknown) => boolean;
}

/** For reads (GET): the admin, in editor mode. */
export async function editorRead(): Promise<EditorAccess | Response> {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  if (!isEditorEnabled()) return notConfigured();
  const secret = appSecret();
  if (!secret) return notConfigured();
  const uid = admin.user.uid;
  return { uid, secret, csrfOk: (t) => typeof t === "string" && verifyCsrfToken(secret, uid, t) };
}

/** For mutations (POST): editorRead plus a same-origin request. The caller still checks the CSRF token. */
export async function editorWrite(req: Request): Promise<EditorAccess | Response> {
  const access = await editorRead();
  if (access instanceof Response) return access;
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  return access;
}

/** A JSON body, only as application/json (a cross-site form cannot send it), capped in size. */
export async function readJson(req: Request, maxBytes = 1_000_000): Promise<Record<string, unknown> | Response> {
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "invalid" }, 415);
  const text = await req.text().catch(() => "");
  if (!text || text.length > maxBytes) return json({ error: "invalid" }, 400);
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : json({ error: "invalid" }, 400);
  } catch {
    return json({ error: "invalid" }, 400);
  }
}
