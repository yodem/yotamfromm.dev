// HMAC signature for the weekly pipeline's webhooks (E7), both directions:
//   the job, started by hand → the site (/api/pipeline/webhook): claim a run, report a stage, raise an alert;
//   the site's "run now" button → PIPELINE_TRIGGER_URL, which has no listener now (docs/adr/0006).
// Header: `x-pipeline-signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>`.
// The secret is PIPELINE_WEBHOOK_SECRET, read from env by the caller; there is no fallback secret.
// Imports node:crypto only, so the Next app and the Node job (type stripping) load the same file.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SIGNATURE_HEADER = "x-pipeline-signature";
/** Largest clock skew accepted, either way. A replay older than this fails. */
export const SIGNATURE_TOLERANCE_S = 300;
/** A body larger than this is refused before any parsing (a finished draft fits easily). */
export const MAX_BODY_BYTES = 512 * 1024;

const mac = (secret: string, t: number, body: string) => createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");

export function signBody(secret: string, body: string, nowMs: number = Date.now()): string {
  if (!secret) throw new Error("PIPELINE_WEBHOOK_SECRET is not set");
  const t = Math.floor(nowMs / 1000);
  return `t=${t},v1=${mac(secret, t, body)}`;
}

export type SignatureCheck = { ok: true } | { ok: false; reason: "no-secret" | "missing" | "malformed" | "stale" | "mismatch" };

export function verifySignature(
  secret: string | undefined | null,
  body: string,
  header: string | null | undefined,
  nowMs: number = Date.now(),
): SignatureCheck {
  if (!secret) return { ok: false, reason: "no-secret" };
  if (!header) return { ok: false, reason: "missing" };
  const parts = new Map(header.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const t = Number(parts.get("t"));
  const v1 = parts.get("v1") ?? "";
  if (!Number.isInteger(t) || !/^[0-9a-f]{64}$/.test(v1)) return { ok: false, reason: "malformed" };
  if (Math.abs(nowMs / 1000 - t) > SIGNATURE_TOLERANCE_S) return { ok: false, reason: "stale" };
  const expected = Buffer.from(mac(secret, t, body), "utf8");
  const given = Buffer.from(v1, "utf8");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "mismatch" };
  return { ok: true };
}
