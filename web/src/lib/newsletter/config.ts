// Newsletter settings. Every check reads process.env when called, never at module scope.
import { appSecret } from "../config";

/** A digest run holds its week this long; a run that crashed without releasing it can be resumed after that. */
export const DIGEST_LEASE_MS = 15 * 60_000;
/** Per-IP subscribe window. The count (3) is checkRateLimit's own RATE_LIMIT.max, shared with comments and contact. */
export const SUBSCRIBE_WINDOW_MS = 10 * 60_000;

/** A rejoin link (sent to an address that unsubscribed and typed itself into the form again) is valid this long. */
export const REJOIN_TTL_MS = 48 * 3_600_000;
/** At most one rejoin mail per address in this window, enforced in the database. */
export const REJOIN_WINDOW_MS = 24 * 3_600_000;

/** Signs unsubscribe tokens. NEWSLETTER_SECRET, else AUTH_SECRET (or the stub secret on local/test runs). */
export function newsletterSecret(): string | null {
  return process.env.NEWSLETTER_SECRET || appSecret();
}

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Null when unset: the cron endpoint then refuses to run. */
export function cronSecret(): string | null {
  return process.env.CRON_SECRET || null;
}

/**
 * Resend segment (formerly "audience") for the Broadcast adapter. Not used to pick the digest sender any more
 * (2026-10-23): digests always go one mail per DB-eligible subscriber, so the provider list can never override an
 * unsubscribe or a pause stored in the database.
 */
export function resendSegmentId(): string | null {
  return process.env.RESEND_SEGMENT_ID || null;
}
