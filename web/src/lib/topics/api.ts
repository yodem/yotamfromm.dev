// The admin topics routes' shared gate. Order, as in every admin mutation: authorize -> writable -> csrf -> body.
import { requireAdminApi } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { ContentStoreError } from "@/lib/content-store";
import { json, notConfigured, unavailable } from "@/lib/http";
import type { AppSession } from "@/lib/session";
import { isTopicsWritable } from "./store";

/** For a write: the admin session and the parsed JSON body, or the response to send. */
export async function guardTopicWrite(req: Request): Promise<{ admin: AppSession; body: unknown } | Response> {
  const admin = await requireAdminApi(); // 503 unconfigured, 401 signed out, 403 not the allowlisted admin
  if (admin instanceof Response) return admin;
  const secret = appSecret();
  if (!secret) return notConfigured();
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  if (!verifyCsrfToken(secret, admin.user.uid, req.headers.get("x-csrf-token"))) return json({ error: "csrf" }, 403);
  if (!isTopicsWritable()) return json({ error: "read_only" }, 503); // Vercel: edit content/topics.yaml in the repo
  try {
    return { admin, body: await req.json() };
  } catch {
    return json({ error: "invalid" }, 400);
  }
}

/** A failed topics write: the branch moved (GitHub store) is a 409; anything else is the usual retryable 503. */
export const storeFailure = (e: unknown): Response =>
  e instanceof ContentStoreError && e.code === "conflict" ? json({ error: "conflict" }, 409) : unavailable();
