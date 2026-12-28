// The weekly digest: code only, no AI step. Everything newly published in any of the three modes, one section each.
import type { Item } from "../schema";
import type { DigestSender } from "./sender";
import type { SubscriberStore } from "./store";
import { renderDigestMail } from "./digest-mail";

export { itemUrl } from "./digest-mail";

const DAY = 86_400_000;
const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** ISO-8601 week key (UTC), e.g. "2026-W43". One digest per key. */
export function weekKey(now: Date): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dow = d.getUTCDay() || 7; // Monday 1 … Sunday 7
  d.setUTCDate(d.getUTCDate() + 4 - dow); // the Thursday of this week decides the year
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/**
 * The reporting period of a run: the last complete Sunday-Saturday week (UTC) before the run day, keyed by the ISO
 * week of its Saturday. The key and the window come from the same period, so every run in one week (the Sunday
 * cron, a retried cron, a manual send on any later day before the next Sunday) has one key and one window, and every
 * date falls in exactly one period. With the Sunday 05:00 cron this is the seven days before the run; an item dated
 * on the run day waits for the next period.
 */
export function digestPeriod(now: Date): { key: string; from: string; to: string } {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const end = new Date(today - (now.getUTCDay() + 1) * DAY); // Sunday 0 → yesterday; Saturday 6 → a week ago
  return { key: weekKey(end), from: ymd(new Date(end.getTime() - 6 * DAY)), to: ymd(end) };
}

/** Published items whose publishedAt is in the run's reporting period (digestPeriod), newest first. Drafts never pass. */
export function selectDigestItems(items: Item[], now: Date): Item[] {
  const { from, to } = digestPeriod(now);
  return items
    .filter((i) => i.status === "published" && i.publishedAt >= from && i.publishedAt <= to)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
}

/** The weekly mail: a two-sentence intro and one section per mode. */
export function renderDigest(items: Item[], opts: { baseUrl: string; unsubscribeUrl: string; now?: Date }): { subject: string; html: string; text: string } {
  return renderDigestMail(items, opts);
}

export type DigestOutcome =
  | { reason: "paused" | "empty" | "no-recipients"; sent: 0; week: string }
  | { reason: "already-sent" | "in-progress"; sent: 0; week: string }
  | { reason: "sent" | "partial" | "failed"; sent: number; recipients: number; week: string; items: number };

/**
 * One weekly run, resumable. Order: pause → empty period (sends nothing, claims nothing) → list the recipients (a
 * failure here claims nothing) → take the week's lease (a concurrent run, or a finished week, stops here) → mail
 * only the recipients without a delivery checkpoint, checkpointing each accepted mail → finish.
 * "sent": every recipient has the digest; the week is closed. No active recipients: "no-recipients", nothing claimed or closed. "failed" (0 of N) and "partial"
 * release the lease, so a retry in the same period mails only the recipients still missing. A throw releases the
 * lease too. A process that dies outright keeps its lease for DIGEST_LEASE_MS, then a retry resumes. A mail accepted
 * whose checkpoint write then failed may go again on retry; the per-recipient idempotency key lets Resend drop it.
 */
export async function runDigest(deps: {
  store: SubscriberStore;
  sender: DigestSender;
  items: Item[];
  now: Date;
  baseUrl: string;
}): Promise<DigestOutcome> {
  const week = digestPeriod(deps.now).key;
  if (await deps.store.isPaused()) return { reason: "paused", sent: 0, week };
  const selected = selectDigestItems(deps.items, deps.now);
  if (selected.length === 0) return { reason: "empty", sent: 0, week };
  const recipients = await deps.store.listRecipients();
  // Nobody to mail: claim nothing and close nothing, so the week can still be sent once there are subscribers.
  if (recipients.length === 0) return { reason: "no-recipients", sent: 0, week };
  const begun = await deps.store.beginDigestRun(week, selected.map((i) => `${i.mode}/${i.slug}`), deps.now);
  if (begun.status !== "started") return { reason: begun.status, sent: 0, week };
  const lease = begun.lease;
  try {
    const done = new Set(await deps.store.deliveredIds(week));
    const pending = recipients.filter((r) => !done.has(r.id));
    const already = recipients.length - pending.length;
    const { subject } = renderDigest(selected, { baseUrl: deps.baseUrl, unsubscribeUrl: "", now: deps.now });
    const accepted =
      pending.length === 0
        ? 0
        : await deps.sender.sendDigest({
            week,
            subject,
            recipients: pending,
            render: (unsubscribeUrl) => {
              const r = renderDigest(selected, { baseUrl: deps.baseUrl, unsubscribeUrl, now: deps.now });
              return { html: r.html, text: r.text };
            },
            onDelivered: (id) => deps.store.markDelivered(week, id, deps.now, lease),
          });
    const sent = already + accepted;
    const base = { sent, recipients: recipients.length, week, items: selected.length };
    if (sent >= recipients.length) {
      await deps.store.finishDigestRun(week, recipients.length, sent, lease, deps.now);
      return { reason: "sent", ...base };
    }
    await deps.store.releaseDigestRun(week, lease);
    return { reason: sent === 0 ? "failed" : "partial", ...base };
  } catch (err) {
    await deps.store.releaseDigestRun(week, lease).catch(() => {});
    throw err;
  }
}
