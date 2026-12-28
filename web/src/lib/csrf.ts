import { createHmac, timingSafeEqual } from "node:crypto";

/** Stateless CSRF token tied to the signed-in user: HMAC(secret, "csrf:" + uid). SameSite cookies are the first defence. */
export function makeCsrfToken(secret: string, uid: string): string {
  return createHmac("sha256", secret).update(`csrf:${uid}`).digest("hex");
}

export function verifyCsrfToken(secret: string, uid: string, token: string | null | undefined): boolean {
  if (!token) return false;
  const expected = Buffer.from(makeCsrfToken(secret, uid), "utf8");
  const given = Buffer.from(token, "utf8");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** An Origin header, when present, must be this host. A missing Origin (same-origin GET-like tools) passes. */
export function sameOrigin(origin: string | null, host: string | null): boolean {
  if (origin == null) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
