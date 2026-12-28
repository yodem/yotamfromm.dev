// The subscriber flows the API routes call. Each takes its dependencies, so tests run them against PGlite and the stub.
import type { Mailer } from "../email";
import { heT } from "../../i18n/he";
import { mailSubject, renderMail } from "../mail/layout";
import { REJOIN_TTL_MS, REJOIN_WINDOW_MS } from "./config";
import { getPublished } from "../items";
import type { Item } from "../schema";
import { unsubscribeUrl, type DigestSender } from "./sender";
import type { ConfirmResult, SubscriberStore } from "./store";
import { hashToken, looksLikeConfirmToken, newToken, verifyUnsubscribeToken } from "./tokens";
import { renderWelcomeMail } from "./welcome-mail";

/** The welcome mail to one subscriber, with their own signed unsubscribe link and RFC 8058 headers. True when the provider accepted it. */
export async function sendWelcome(
  deps: { mailer: Mailer; baseUrl: string; secret: string; items?: Item[] },
  s: { id: number; email: string },
): Promise<boolean> {
  try {
    const url = unsubscribeUrl(deps.baseUrl, deps.secret, s.id);
    const { subject, html, text } = renderWelcomeMail({ baseUrl: deps.baseUrl, unsubscribeUrl: url, items: deps.items ?? getPublished() });
    return await deps.mailer.send({
      to: [s.email],
      subject,
      html,
      text,
      headers: { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      idempotencyKey: `welcome-${s.id}`,
    });
  } catch {
    return false;
  }
}

type WelcomeDeps = { store: SubscriberStore; mailer: Mailer; baseUrl: string; secret: string; items?: Item[]; now?: Date };

/**
 * Sends the welcome mail once. A failed welcome is logged (subscriber id only, never the address) and NOT retried: the
 * person is already active and gets every digest. Right before sending, the row is re-read: someone who unsubscribed
 * or paused in the meantime is not mailed.
 */
export async function deliverWelcome(deps: WelcomeDeps, s: { id: number; email: string }): Promise<boolean> {
  let current;
  try {
    current = await deps.store.get(s.id);
  } catch {
    console.warn(`newsletter welcome failed for subscriber ${s.id}`);
    return false;
  }
  if (!current || current.status !== "active" || current.paused) return false;
  let ok = false;
  try {
    ok = await sendWelcome(deps, s);
  } catch {
    ok = false;
  }
  if (!ok) console.warn(`newsletter welcome failed for subscriber ${s.id}`);
  return ok;
}

export const rejoinUrl = (baseUrl: string, token: string): string => `${baseUrl.replace(/\/+$/, "")}/api/newsletter/confirm/?token=${token}`;

/** The rejoin mail: one button to the confirm page (the click, not the mail, brings the address back). */
export function rejoinMail(link: string, unsubUrl?: string): { subject: string; text: string; html: string } {
  const t = heT("notify.rejoin");
  const { html, text } = renderMail({
    heading: t("heading"),
    lead: t("lead"),
    primary: { label: t("cta"), url: link, allowHttp: true },
    footerLinks: unsubUrl ? [{ label: heT("notify.digest")("unsubscribe"), url: unsubUrl, allowHttp: true }] : [],
  });
  return { subject: mailSubject(t("event")), text, html };
}

/**
 * Subscribe an address (single opt-in): a new address is active at once, and only the call that made it active sends
 * the one welcome mail. An already-active address gets nothing. Someone who unsubscribed is never re-subscribed by a
 * form submit: they get one rejoin mail with a link (at most one per address per 24h) and stay out until they click it.
 * The caller answers the same in every case (no enumeration). A refused or failed mail never undoes anything.
 */
export async function subscribe(
  deps: { store: SubscriberStore; mailer: Mailer; baseUrl: string; secret: string; now?: Date; items?: Item[] },
  email: string,
): Promise<"welcomed" | "already-active" | "mail-failed" | "rejoin-sent" | "rejoin-capped"> {
  const { subscriber, becameActive, wasUnsubscribed } = await deps.store.activate(email);
  if (wasUnsubscribed) {
    const now = deps.now ?? new Date();
    const token = newToken();
    const issued = await deps.store.issueRejoinToken(
      subscriber.email,
      hashToken(token),
      new Date(now.getTime() + REJOIN_TTL_MS),
      new Date(now.getTime() - REJOIN_WINDOW_MS),
    );
    if (issued.result !== "issued") return "rejoin-capped";
    try {
      const unsub = unsubscribeUrl(deps.baseUrl, deps.secret, subscriber.id);
      const ok = await deps.mailer.send({
        to: [subscriber.email],
        ...rejoinMail(rejoinUrl(deps.baseUrl, token), unsub),
        headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        idempotencyKey: `rejoin-${hashToken(token).slice(0, 32)}`,
      });
      return ok ? "rejoin-sent" : "mail-failed";
    } catch {
      return "mail-failed";
    }
  }
  if (!becameActive) return "already-active";
  // Everything after activation is best effort: any failure (content loading, rendering, send) is logged by id and the
  // answer stays the same, so the form never tells a new address from an existing one.
  try {
    return (await deliverWelcome(deps, subscriber)) ? "welcomed" : "mail-failed";
  } catch {
    console.warn(`newsletter welcome failed for subscriber ${subscriber.id}`);
    return "mail-failed";
  }
}

/** Most pending rows one admin click activates and welcomes: bounded so a request timeout cannot strand active-but-unwelcomed rows. */
export const ACTIVATE_BATCH = 25;

/** Admin: activate the next batch of pending subscribers and welcome exactly those. `remaining` = rows a further click would take. Paused, rejoin-pending and unsubscribed rows are untouched. */
export async function activatePending(deps: WelcomeDeps): Promise<{ activated: number; welcomed: number; remaining: number }> {
  const rows = await deps.store.activatePendingBatch(ACTIVATE_BATCH);
  let welcomed = 0;
  for (const r of rows) {
    try {
      if (await deliverWelcome(deps, r)) welcomed++;
    } catch {
      console.warn(`newsletter welcome failed for subscriber ${r.id}`);
    }
  }
  return { activated: rows.length, welcomed, remaining: await deps.store.countActivatable() };
}

export async function confirm(
  deps: { store: SubscriberStore; sender?: DigestSender | null; now: Date },
  token: string | null,
): Promise<ConfirmResult> {
  if (!looksLikeConfirmToken(token)) return { ok: false, reason: "unknown" };
  const r = await deps.store.consumeConfirmToken(hashToken(token), deps.now);
  if (r.ok && deps.sender?.syncContact) {
    const s = await deps.store.get(r.subscriberId);
    if (s) await deps.sender.syncContact(s.email, true).catch(() => {});
  }
  return r;
}

/**
 * Unsubscribe. True once the database row is unsubscribed: that row is the only gate on digest mail (digests go to
 * DB-derived recipients only, never to a provider list), so the address is out of the next digest even when the
 * best-effort provider mirror below fails.
 */
export async function unsubscribe(
  deps: { store: SubscriberStore; sender?: DigestSender | null; secret: string },
  token: string | null,
): Promise<boolean> {
  const id = verifyUnsubscribeToken(deps.secret, token);
  if (id == null) return false;
  if (!(await deps.store.unsubscribe(id))) return false;
  if (deps.sender?.syncContact) {
    const s = await deps.store.get(id);
    if (s) await deps.sender.syncContact(s.email, false).catch(() => {});
  }
  return true;
}
