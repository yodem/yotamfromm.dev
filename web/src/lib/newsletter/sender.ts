// How a digest leaves: one mail per DB-eligible subscriber through the mail seam (stub locally, Resend /emails).
// The subscriber table is the only source of truth for who gets mail: an unsubscribe or a pause stored there takes
// effect whatever any provider list says. The Resend Broadcast adapter below is kept but no longer selected
// (2026-10-23 review): a broadcast goes to the provider segment, which ignored failed unsubscribe syncs and never
// learnt about pauses. Bringing it back needs a durable sync outbox and a reconcile step before each broadcast.
import { getMailer, mailFrom, resendRequest, type Mailer } from "../email";
import { unsubscribeToken } from "./tokens";

export interface DigestJob {
  week: string;
  subject: string;
  recipients: { id: number; email: string }[];
  /** Renders the mail around the given unsubscribe URL. */
  render(unsubscribeUrl: string): { html: string; text: string };
  /** Delivery checkpoint, awaited after each accepted mail. A failure here propagates (the run must stop). */
  onDelivered?(subscriberId: number): Promise<void>;
}

export interface DigestSender {
  readonly kind: "per-recipient" | "resend-broadcast";
  /** How many recipients the provider accepted. A provider failure never throws; a checkpoint failure does. */
  sendDigest(job: DigestJob): Promise<number>;
  /** Mirror a subscription change to the provider's list, when it keeps one. */
  syncContact?(email: string, subscribed: boolean): Promise<void>;
}

export const unsubscribeUrl = (baseUrl: string, secret: string, id: number): string =>
  `${baseUrl.replace(/\/+$/, "")}/api/newsletter/unsubscribe/?token=${unsubscribeToken(secret, id)}`;

/** One mail per subscriber, each with its own RFC 8058 one-click unsubscribe headers. Sequential: a small list. */
export function perRecipientSender(mailer: Mailer, opts: { secret: string; baseUrl: string }): DigestSender {
  return {
    kind: "per-recipient",
    async sendDigest(job) {
      let sent = 0;
      for (const r of job.recipients) {
        const url = unsubscribeUrl(opts.baseUrl, opts.secret, r.id);
        const { html, text } = job.render(url);
        const ok = await mailer
          .send({
            to: [r.email],
            subject: job.subject,
            html,
            text,
            headers: { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
            idempotencyKey: `digest-${job.week}-${r.id}`,
          })
          .catch(() => false);
        if (ok) {
          sent++;
          await job.onDelivered?.(r.id);
        }
      }
      return sent;
    },
  };
}

/** Resend Broadcasts: https://resend.com/docs/api-reference/broadcasts/create-broadcast (send: true creates and sends). */
export function resendBroadcastSender(apiKey: string, segmentId: string): DigestSender {
  return {
    kind: "resend-broadcast",
    async sendDigest(job) {
      // Resend fills in the per-contact unsubscribe link and adds the List-Unsubscribe headers itself.
      const { html, text } = job.render("{{{RESEND_UNSUBSCRIBE_URL}}}");
      const res = await resendRequest(apiKey, "/broadcasts", {
        idempotencyKey: `digest-${job.week}`,
        body: { segment_id: segmentId, from: mailFrom(), subject: job.subject, html, text, name: `digest ${job.week}`, send: true },
      });
      if (!res?.ok) return 0;
      for (const r of job.recipients) await job.onDelivered?.(r.id);
      return job.recipients.length;
    },
    async syncContact(email, subscribed) {
      if (subscribed) {
        const created = await resendRequest(apiKey, "/contacts", {
          body: { email, unsubscribed: false, segments: [{ id: segmentId }] },
        });
        if (created?.ok) return;
      }
      // Already a contact (create refused), or leaving: set the global broadcast flag. A refused or timed-out call
      // throws, so a caller can tell a failed sync from a done one.
      const res = await resendRequest(apiKey, `/contacts/${encodeURIComponent(email)}`, { method: "PATCH", body: { unsubscribed: !subscribed } });
      if (!res?.ok) throw new Error("contact sync failed");
    },
  };
}

/**
 * The digest sender for this deployment, or null when no mail is configured. Always per-recipient, to DB-derived
 * recipients only (RESEND_SEGMENT_ID no longer switches to broadcasts; see the note at the top).
 */
export function getDigestSender(opts: { secret: string; baseUrl: string }): DigestSender | null {
  const mailer = getMailer();
  return mailer ? perRecipientSender(mailer, opts) : null;
}
