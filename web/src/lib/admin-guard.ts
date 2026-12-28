import type { Metadata } from "next";
import { forbidden, redirect } from "next/navigation";
import { safeCallbackPath } from "./callback";
import { isAdminConfigured } from "./config";
import { json } from "./http";
import { getSession, type AppSession } from "./session";

// The admin allowlist: one user, Yotam, by his immutable GitHub numeric id (ADMIN_GITHUB_ID).
// v3 policy (Phase 3, 2026-10-22): signed out → pages redirect to sign-in, APIs answer 401; signed in as anyone
// else → 403. This replaces v1's "indistinguishable 404" on purpose (plan Task 7: "unauthenticated /admin →
// redirect"). Not configured → a notice (pages) or 503 (APIs), never a redirect to a sign-in that cannot work.

/** The one allowlist check: the session's immutable GitHub numeric id equals ADMIN_GITHUB_ID. */
export function isAllowlisted(
  session: { user?: { githubId?: string } } | null | undefined,
  adminId: string | undefined = process.env.ADMIN_GITHUB_ID,
): boolean {
  const id = session?.user?.githubId;
  return Boolean(adminId) && typeof id === "string" && id === adminId;
}

export type AdminGate =
  | { kind: "ok"; session: AppSession }
  | { kind: "not-configured" }
  | { kind: "signed-out" }
  | { kind: "forbidden" };

/** Pure: what a request with this session gets. */
export function decideAdmin(configured: boolean, session: AppSession | null): AdminGate {
  if (!configured) return { kind: "not-configured" };
  if (!session) return { kind: "signed-out" };
  if (!isAllowlisted(session)) return { kind: "forbidden" };
  return { kind: "ok", session };
}

/** The current request's gate. Auth.js is only reached when admin is configured (see session.ts). */
export async function adminGate(): Promise<AdminGate> {
  if (!isAdminConfigured()) return decideAdmin(false, null);
  return decideAdmin(true, await getSession());
}

/** Auth.js sign-in page, coming back to `path` (same-site paths only). */
export function signInUrl(path: string): string {
  return `/api/auth/signin/?callbackUrl=${encodeURIComponent(safeCallbackPath(path))}`;
}

export type AdminPageGate = Exclude<AdminGate, { kind: "signed-out" }>;

/**
 * For admin pages, re-checked in every page: a signed-out visitor is redirected to sign-in, and a signed-in user who
 * is not the admin gets a real HTTP 403 through forbidden() (experimental.authInterrupts; app/admin/forbidden.tsx
 * renders the Hebrew view). Both throw. The page renders <AdminBlocked> for "not-configured".
 */
export async function adminPage(path: string): Promise<AdminPageGate> {
  const gate = await adminGate();
  if (gate.kind === "signed-out") redirect(signInUrl(path));
  if (gate.kind === "forbidden") forbidden();
  return gate;
}

/** The response for any path that does not exist (the admin's unknown API paths, and the site's /api/* catch-all). */
export function notFoundResponse(): Response {
  return new Response("Not Found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export const unauthorizedResponse = (): Response => json({ error: "unauthorized" }, 401);
export const forbiddenResponse = (): Response => json({ error: "forbidden" }, 403);

/** For admin route handlers: the admin session, or 503 (unconfigured) / 401 (signed out) / 403 (not allowlisted). */
export async function requireAdminApi(): Promise<AppSession | Response> {
  const gate = await adminGate();
  switch (gate.kind) {
    case "ok":
      return gate.session;
    case "not-configured":
      return json({ configured: false }, 503);
    case "signed-out":
      return unauthorizedResponse();
    case "forbidden":
      return forbiddenResponse();
  }
}

/** Handler for the HTTP methods an admin route does not implement: the guard first, then 405. */
export async function otherMethod(): Promise<Response> {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  return json({ error: "method_not_allowed" }, 405);
}

/** Page metadata for admin pages: the title and noindex (X-Robots-Tag also covers everything under /admin). */
export async function adminMetadata(title: string): Promise<Metadata> {
  return { title, robots: { index: false, follow: false } };
}
