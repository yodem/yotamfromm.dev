// The one layout for every mail the site sends (owner notices and reader mail alike): a heading, a short lead,
// optional blocks (paragraphs, a quote, links, a short list of entries), one primary button and a plain footer.
// HTML and the text twin are built from the same input. Hebrew is RTL, English LTR. Plain on purpose: system
// font, no images, no tracking pixel, no colour literals (the mail client's own light/dark colours apply).
// Every value is escaped; links are https only (the site's own origin may be http in dev; `allowHttp` opts one
// trusted internal link in, e.g. a draft preview on the dev server).
import { tFor } from "../../i18n/he";
import { siteUrl } from "../site";

export type MailLocale = "he" | "en";

export interface MailLink {
  label: string;
  url: string;
  /** For links the server built from its own configuration (a preview on the dev server, a base URL passed in). Never set from user input. */
  allowHttp?: boolean;
}

export interface MailEntry {
  kicker?: string;
  title: string;
  url: string;
  summary?: string;
  allowHttp?: boolean;
}

export type MailBlock =
  | { type: "p"; text: string }
  /** Someone else's words (a comment, a message): indented, escaped like everything else. */
  | { type: "quote"; text: string }
  | { type: "links"; items: MailLink[] }
  | { type: "entries"; items: MailEntry[] };

export interface RenderMailInput {
  locale?: MailLocale;
  heading: string;
  lead?: string;
  blocks?: MailBlock[];
  /** The mail's one button. Dropped from both twins when its URL is not allowed. */
  primary?: MailLink;
  /** Small links under the footer line, e.g. "stop for this comment". */
  footerLinks?: MailLink[];
  /** Overrides the default footer ("sent from <host>"). */
  footer?: string;
}

export interface RenderedMail {
  html: string;
  text: string;
}

/** The site's host, from the site config (SITE_URL), read on every call. */
export function siteHost(): string {
  try {
    return new URL(siteUrl()).host;
  } catch {
    return "site";
  }
}

const oneLine = (s: string) => s.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").replace(/\s+/g, " ").trim();

/** `[<host>] <event>: <title>`. The event names what happened, so the inbox shows a notice, not a promotion. */
export function mailSubject(event: string, title?: string): string {
  const e = oneLine(event);
  const t = title ? oneLine(title) : "";
  return `[${siteHost()}] ${e}${t ? `: ${t.slice(0, 140)}` : ""}`;
}

export const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function allowedUrl(l: { url: string; allowHttp?: boolean }): string | null {
  try {
    const url = new URL(l.url);
    if (url.protocol === "https:") return url.toString();
    if (url.protocol === "http:" && (l.allowHttp || url.origin === new URL(siteUrl()).origin)) return url.toString();
    return null;
  } catch {
    return null;
  }
}

const P = "margin-block:0 16px;";
const LINK_BTN = "display:inline-block;padding-block:10px;padding-inline:20px;border:2px solid currentColor;border-radius:8px;font-weight:bold;text-decoration:none;";

function link(l: MailLink): { html: string; text: string } | null {
  const safe = allowedUrl(l);
  return safe ? { html: `<a href="${esc(safe)}">${esc(l.label)}</a>`, text: `${l.label}: ${safe}` } : null;
}

function block(b: MailBlock): { html: string; text: string[] } {
  switch (b.type) {
    case "p":
      return { html: `<p style="${P}">${esc(b.text)}</p>`, text: [b.text, ""] };
    case "quote":
      return {
        html: `<blockquote dir="auto" style="${P}margin-inline:0;padding-inline-start:12px;border-inline-start:3px solid currentColor;white-space:pre-wrap;">${esc(b.text)}</blockquote>`,
        text: b.text.split("\n").map((l) => `> ${l}`).concat(""),
      };
    case "links": {
      const items = b.items.map(link).filter((x): x is { html: string; text: string } => x != null);
      if (items.length === 0) return { html: "", text: [] };
      return {
        html: `<ul style="padding-inline-start:20px;${P}">${items.map((i) => `<li>${i.html}</li>`).join("")}</ul>`,
        text: [...items.map((i) => i.text), ""],
      };
    }
    case "entries": {
      const items = b.items
        .map((e) => ({ e, url: allowedUrl(e) }))
        .filter((x): x is { e: MailEntry; url: string } => x.url != null);
      if (items.length === 0) return { html: "", text: [] };
      const html = items
        .map(
          ({ e, url }) =>
            `<div style="${P}">${e.kicker ? `<div style="font-size:13px;">${esc(e.kicker)}</div>` : ""}<div style="font-size:18px;font-weight:bold;"><a href="${esc(url)}">${esc(e.title)}</a></div>${e.summary ? `<div>${esc(e.summary)}</div>` : ""}</div>`,
        )
        .join("\n");
      const text = items.flatMap(({ e, url }) => [`${e.kicker ? `${e.kicker}: ` : ""}${e.title}`, ...(e.summary ? [e.summary] : []), url, ""]);
      return { html, text };
    }
  }
}

export function renderMail(i: RenderMailInput): RenderedMail {
  const locale = i.locale ?? "he";
  const dir = locale === "en" ? "ltr" : "rtl";
  const blocks = (i.blocks ?? []).map(block);
  const primary = i.primary ? link(i.primary) : null;
  const primaryUrl = i.primary ? allowedUrl(i.primary) : null;
  const footerLinks = (i.footerLinks ?? []).map(link).filter((x): x is { html: string; text: string } => x != null);
  const footer = i.footer ?? tFor(locale, "mail")("sentFrom", { host: siteHost() });

  const text =
    [
      i.heading,
      "",
      ...(i.lead ? [i.lead, ""] : []),
      ...blocks.flatMap((b) => b.text),
      ...(primary ? [primary.text, ""] : []),
      footer,
      ...footerLinks.map((l) => l.text),
    ]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n";

  const html = `<!doctype html>
<html dir="${dir}" lang="${locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(i.heading)}</title></head>
<body style="margin:0;padding-block:24px;padding-inline:16px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;direction:${dir};text-align:start;">
${i.lead ? `<span style="display:none;overflow:hidden;line-height:0;max-height:0;opacity:0;">${esc(i.lead)}</span>\n` : ""}<div style="max-inline-size:560px;margin-inline:auto;">
<h1 style="font-size:22px;margin-block:0 16px;">${esc(i.heading)}</h1>
${i.lead ? `<p style="${P}">${esc(i.lead)}</p>\n` : ""}${blocks.map((b) => b.html).filter(Boolean).join("\n")}
${primaryUrl && i.primary ? `<p style="${P}"><a href="${esc(primaryUrl)}" style="${LINK_BTN}">${esc(i.primary.label)}</a></p>` : ""}
<p style="margin-block:24px 4px;font-size:14px;opacity:0.75;">${esc(footer)}</p>
${footerLinks.length ? `<p style="margin:0;font-size:14px;">${footerLinks.map((l) => l.html).join(" · ")}</p>` : ""}
</div>
</body>
</html>`;
  return { html, text };
}
