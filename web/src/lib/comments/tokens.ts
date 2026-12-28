// Signed tokens for the reply-mail flow. Nothing here is stored: each token is "<fields>.<hmac>" over a purpose
// string, so a token minted for one purpose never verifies as another, and none carries an address.
//   confirm   <commentId>.<issuedAtMs>.<mac>   expires after 7 days; reply mail turns on for that one comment (bound to a per-comment nonce)
//   stop      <scope>.<commentId>.<mac>        scope "one" = this comment only, "all" = every reply mail to that address
import { createHmac, timingSafeEqual } from "node:crypto";

export const CONFIRM_TTL_MS = 7 * 24 * 3_600_000;
/** At most this many confirmation mails to one address per window (race-safe in the store). */
export const CONFIRM_PER_ADDRESS = { max: 3, windowMs: 24 * 3_600_000 } as const;

const mac = (secret: string, purpose: string) => createHmac("sha256", secret).update(purpose).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The key of the confirmed-address table: a keyed hash of the lower-cased address. The address itself is not stored there. */
export function addressHash(secret: string, email: string): string {
  return createHmac("sha256", secret).update(`comment-address:${email.trim().toLowerCase()}`).digest("hex");
}

/** Bound to the comment id AND the comment's secret notify nonce, so stop (which rotates the nonce) kills old tokens. */
export function confirmToken(secret: string, commentId: number, issuedAtMs: number, nonce: string): string {
  return `${commentId}.${issuedAtMs}.${mac(secret, `comment-confirm:${commentId}:${issuedAtMs}:${nonce}`)}`;
}

/** The comment id of a well-formed, unexpired confirm token (not yet checked against the nonce), else null. */
export function peekConfirmToken(token: string | null | undefined, nowMs: number): number | null {
  const m = /^(\d{1,12})\.(\d{1,13})\.([A-Za-z0-9_-]{43})$/.exec(token ?? "");
  if (!m) return null;
  const age = nowMs - Number(m[2]);
  return age < 0 || age > CONFIRM_TTL_MS ? null : Number(m[1]);
}

/** The comment id, or null when the token is malformed, forged, expired, or not minted for this nonce. */
export function verifyConfirmToken(secret: string, token: string | null | undefined, nowMs: number, nonce: string | null | undefined): number | null {
  const id = peekConfirmToken(token, nowMs);
  if (id == null || !nonce) return null;
  const m = /^(\d{1,12})\.(\d{1,13})\.([A-Za-z0-9_-]{43})$/.exec(token as string)!;
  return safeEqual(m[3], mac(secret, `comment-confirm:${id}:${Number(m[2])}:${nonce}`)) ? id : null;
}

export type StopScope = "one" | "all";

export function stopToken(secret: string, scope: StopScope, commentId: number): string {
  return `${scope}.${commentId}.${mac(secret, `comment-stop:${scope}:${commentId}`)}`;
}

export function verifyStopToken(secret: string, token: string | null | undefined): { scope: StopScope; commentId: number } | null {
  const m = /^(one|all)\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token ?? "");
  if (!m) return null;
  const scope = m[1] as StopScope;
  const commentId = Number(m[2]);
  return safeEqual(m[3], mac(secret, `comment-stop:${scope}:${commentId}`)) ? { scope, commentId } : null;
}
