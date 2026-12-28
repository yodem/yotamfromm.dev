// The two mails a commenter can get: the one-time confirmation, and a reply notice. Both are Hebrew, built with the
// shared layout, and sent to an address that came from the opt-in (never typed into a mail by the request body).
import { getMailer, type SendOutcome } from "../email";
import { mailSubject, renderMail } from "../mail/layout";
import { heT } from "../../i18n/he";
import { siteUrl } from "../site";
import { addressHash, CONFIRM_PER_ADDRESS, confirmToken, stopToken } from "./tokens";
import type { CommentStore } from "./store";

const base = () => siteUrl().replace(/\/+$/, "");

export const confirmUrl = (token: string) => `${base()}/api/comments/confirm/?token=${encodeURIComponent(token)}`;
export const stopUrl = (token: string) => `${base()}/api/comments/stop/?token=${encodeURIComponent(token)}`;

/** The confirmation mail. Deliberately thin: the item's real title and nothing the commenter typed. */
export function replyConfirmEmail(i: { commentId: number; title: string; secret: string; nonce: string; nowMs: number }) {
  const t = heT("notify.replyConfirm");
  const { html, text } = renderMail({
    heading: t("heading"),
    lead: t("lead", { title: i.title }),
    primary: { label: t("cta"), url: confirmUrl(confirmToken(i.secret, i.commentId, i.nowMs, i.nonce)) },
    footer: t("footer"),
  });
  return { subject: mailSubject(t("event"), i.title), html, text };
}

/**
 * Sends this comment's own confirmation mail (per-subscription double opt-in: no address-level shortcut), when today's
 * cap (3 per address, claimed atomically) allows it. Never throws and never reveals anything: the comment is saved.
 */
export async function maybeSendConfirm(
  store: CommentStore,
  i: { commentId: number; email: string; title: string; secret: string },
  nowMs: number = Date.now(),
): Promise<boolean> {
  const target = await store.notifyTarget(i.commentId);
  if (!target?.notifyNonce) return false;
  // No mailer configured: reserve nothing (a slot is only spent by a mail that actually goes out).
  const mailer = getMailer();
  if (!mailer) return false;
  const reservation = await store.reserveConfirmSend(addressHash(i.secret, i.email), CONFIRM_PER_ADDRESS);
  if (reservation == null) return false;
  // One stable idempotency key per reservation: a retried or duplicated request for this slot is one mail at Resend.
  let outcome: SendOutcome = "unknown";
  try {
    const mail = replyConfirmEmail({ commentId: i.commentId, title: i.title, secret: i.secret, nonce: target.notifyNonce, nowMs });
    const message = { to: [i.email], ...mail, idempotencyKey: `comment-confirm-${i.commentId}-${reservation}` };
    outcome = mailer.sendWithOutcome ? await mailer.sendWithOutcome(message) : (await mailer.send(message)) ? "sent" : "unknown";
  } catch (err) {
    // Send is documented never to throw; if it does, the outcome is unknown (the slot stays spent) and only the name is logged.
    console.error(`comments confirm mail: send threw (${err instanceof Error ? err.name : "unknown"})`);
  }
  const sent = outcome === "sent";
  // Only a definite rejection gives the slot back; an unknown outcome may have gone out, so it keeps counting.
  if (outcome === "rejected") {
    try {
      await store.releaseConfirmSend(reservation);
    } catch (err) {
      // Failing to give the slot back only costs this address one slot of today's cap; log it, never fail the comment.
      console.error(`comments confirm mail: release failed (${err instanceof Error ? err.name : "unknown"})`);
    }
  }
  return sent;
}

export interface ReplyNotice {
  /** The comment that was answered (its author is the recipient). */
  targetId: number;
  /** The new reply. */
  replyId: number;
  replierId: string;
  replierEmail: string | null;
  replierName: string;
  body: string;
  title: string;
  /** Absolute URL of the item's page. */
  pageUrl: string;
  secret: string;
}

/** Reply mail, only to the answered comment's author, only when that comment opted in and confirmed its own token. */
export async function notifyReply(store: CommentStore, n: ReplyNotice): Promise<boolean> {
  const target = await store.notifyTarget(n.targetId);
  if (!target || target.status !== "visible" || !target.notifyReplies || !target.email) return false;
  if (target.authorId === n.replierId) return false; // never to oneself
  const mailer = getMailer();
  if (!mailer) return false;
  const t = heT("notify.reply");
  const oneUrl = stopUrl(stopToken(n.secret, "one", n.targetId));
  const allUrl = stopUrl(stopToken(n.secret, "all", n.targetId));
  const m = heT("mail");
  const { html, text } = renderMail({
    heading: t("heading"),
    lead: t("lead", { title: n.title }),
    blocks: [
      { type: "p", text: t("from", { name: n.replierName }) },
      { type: "quote", text: n.body },
    ],
    primary: { label: t("cta"), url: `${n.pageUrl}#comment-${n.replyId}` },
    footer: t("footer", { title: n.title }),
    footerLinks: [
      { label: m("stopOne"), url: oneUrl },
      { label: m("stopAll"), url: allUrl },
    ],
  });
  return mailer.send({
    to: [target.email],
    subject: mailSubject(t("event"), n.title),
    html,
    text,
    headers: { "List-Unsubscribe": `<${allUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    idempotencyKey: `reply-${n.replyId}`,
  });
}
