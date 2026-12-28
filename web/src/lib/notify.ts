import { getMailer, ownerEmail } from "./email";
import { mailSubject, renderMail } from "./mail/layout";
import type { Mode } from "./schema";
import { siteUrl } from "./site";
import { heT } from "../i18n/he";

export { MAIL_TIMEOUT_MS } from "./email";

/**
 * Mail to the site owner (OWNER_EMAIL, else the contact address) through the mail seam (Resend, or the stub on
 * local/test runs). False when mail is not configured or the provider refused; bounded by MAIL_TIMEOUT_MS.
 */
export async function sendMail(opts: { subject: string; text: string; html?: string; replyTo?: string }): Promise<boolean> {
  const mailer = getMailer();
  if (!mailer) return false;
  return mailer.send({
    to: [ownerEmail()],
    subject: opts.subject,
    text: opts.text,
    ...(opts.html ? { html: opts.html } : {}),
    replyTo: opts.replyTo,
  });
}

export interface NewCommentNotice {
  mode?: string;
  postSlug: string;
  authorName: string;
  body: string;
  /** The item's title; falls back to the slug. */
  title?: string;
  /** Absolute URL of the comment's page (with #comment-<id> when known). */
  url?: string;
  /** True for a reply, false for a top-level comment. */
  isReply?: boolean;
}

/** The owner's mail for a new comment or reply: Hebrew, the shared layout, a text twin. */
export function newCommentEmail(c: NewCommentNotice): { subject: string; text: string; html: string } {
  const t = heT("notify.comment");
  const title = c.title || c.postSlug;
  const base = siteUrl();
  const { html, text } = renderMail({
    heading: t(c.isReply ? "replyHeading" : "heading", { title }),
    lead: t(c.isReply ? "replyLead" : "lead", { name: c.authorName }),
    blocks: [
      { type: "quote", text: c.body },
      { type: "links", items: [{ label: t("moderate"), url: `${base}/admin/comments/` }] },
    ],
    ...(c.url ? { primary: { label: t("open"), url: c.url } } : {}),
  });
  return { subject: mailSubject(t(c.isReply ? "replyEvent" : "event"), title), text, html };
}

/** One email per new comment or reply (spec 9). Everything in it is escaped; nothing in the body is interpreted. */
export function notifyNewComment(c: NewCommentNotice): Promise<boolean> {
  return sendMail(newCommentEmail(c));
}

// ---------------------------------------------------------------------------------------------------------------
// Draft-ready notification (E6). Hebrew, RTL. It links to the admin screens only: nothing in it publishes, and the
// draft stays a draft until Yotam clicks publish in /admin.

const draftT = () => heT("notify.draft");
const modeName = (m: Mode): string => heT("modes")(m);

export interface DraftReady {
  mode: Mode;
  slug: string;
  title: string;
  /** Optional one-paragraph summary of the draft. */
  summary?: string;
  /** Absolute URL of the draft preview, if the pipeline produced one. */
  previewUrl?: string | null;
  /** Pipeline run id, for the link to /admin/runs/. */
  runId?: number;
  /** Absolute site origin; defaults to siteUrl(). */
  baseUrl?: string;
}

/** Subject, plain text and RTL HTML for the "draft ready" mail. Every interpolated value is escaped. */
export function draftReadyEmail(d: DraftReady): { subject: string; text: string; html: string } {
  const base = (d.baseUrl || siteUrl()).replace(/\/+$/, "");
  const t = draftT();
  const editUrl = `${base}/admin/content/item/?mode=${encodeURIComponent(d.mode)}&slug=${encodeURIComponent(d.slug)}`;
  const runsUrl = `${base}/admin/runs/${d.runId ? `#run-${d.runId}` : ""}`;
  const links = [
    ...(d.previewUrl ? [{ label: t("preview"), url: d.previewUrl, allowHttp: true }] : []),
    { label: t("edit"), url: editUrl },
    { label: t("runs"), url: runsUrl },
  ];
  const { html, text } = renderMail({
    heading: t("heading"),
    lead: t("lead", { title: d.title }),
    blocks: [...(d.summary ? [{ type: "p" as const, text: `${t("summary")}: ${d.summary}` }] : []), { type: "links", items: links }],
    footer: t("footer"),
  });
  return { subject: mailSubject(t("event", { mode: modeName(d.mode) }), d.title), text, html };
}

/** Mail the owner that a draft is ready for review. Test mode applies: owner only until NEWSLETTER_LIVE=1. */
export function notifyDraftReady(d: DraftReady): Promise<boolean> {
  const { subject, text, html } = draftReadyEmail(d);
  return sendMail({ subject, text, html });
}
