import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** A single-use confirmation token: 32 random bytes, base64url (43 chars). Only its hash is stored. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** sha256 is enough at rest for a 256-bit random token (no password stretching needed). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const mac = (secret: string, id: number) => createHmac("sha256", secret).update(`unsubscribe:${id}`).digest("base64url");

/**
 * Unsubscribe token: `<id>.<hmac>`. Stateless, never expires and works any number of times, so the link in an old
 * digest still unsubscribes. It authorises one thing only: unsubscribing that subscriber.
 */
export function unsubscribeToken(secret: string, id: number): string {
  return `${id}.${mac(secret, id)}`;
}

/** The subscriber id, or null when the token is malformed or not signed with this secret. */
export function verifyUnsubscribeToken(secret: string, token: string | null | undefined): number | null {
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token ?? "");
  if (!m) return null;
  const id = Number(m[1]);
  const expected = Buffer.from(mac(secret, id));
  const given = Buffer.from(m[2]);
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}

/** Shape check before touching the database. */
export const looksLikeConfirmToken = (t: string | null | undefined): t is string => /^[A-Za-z0-9_-]{43}$/.test(t ?? "");
