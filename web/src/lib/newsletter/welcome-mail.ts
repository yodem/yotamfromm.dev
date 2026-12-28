// The welcome mail: one email at sign-up. Built from the digest's own blocks (masthead, hero, portrait + intro,
// footer and unsubscribe link); the body is a short thank-you, the weekly promise, and one compact door per mode with
// that mode's newest item. Physical CSS only, no <style>, like the digest.
import type { Item } from "../schema";
import { heT } from "../../i18n/he";
import { esc, mailSubject } from "../mail/layout";
import {
  dirCss, DISP, EN, itemCss, itemMark, itemUrl, mailDocument, mailHeroRow, mailIntroRow, mailMasthead, mailTitleRow, mark, modePage,
  MONO, ORDER, safe, SANS, SERIF, sectionCopy, tbl, titleHtml, tone, type Copy, type PaletteKey, type SectionMode,
} from "./digest-mail";

interface DoorStyle {
  /** Card background and the text colours on it. */
  bg: PaletteKey;
  head?: { bg: PaletteKey; fg: PaletteKey };
  nameFont: string;
  nameSize: string;
  nameFg: PaletteKey;
  shortFont: string;
  shortFg: PaletteKey;
  titleFont: string;
  titleFg: PaletteKey;
  summaryFont: string;
  summaryFg: PaletteKey;
  linkFont: string;
  linkFg: PaletteKey;
  radius: number;
  border?: PaletteKey;
}

const STYLES: Record<SectionMode, DoorStyle> = {
  philosopher: {
    bg: "philosopher.band", nameFont: DISP, nameSize: "26px", nameFg: "philosopher.on-band", shortFont: SANS, shortFg: "philosopher.on-band",
    titleFont: DISP, titleFg: "philosopher.on-band", summaryFont: SANS, summaryFg: "philosopher.on-band", linkFont: SANS, linkFg: "philosopher.on-band",
    radius: 20, border: "home.thread-dark",
  },
  together: {
    bg: "together.soft", head: { bg: "together.band", fg: "together.on-band" }, nameFont: DISP, nameSize: "26px", nameFg: "together.on-band",
    shortFont: SANS, shortFg: "together.on-band", titleFont: DISP, titleFg: "together.text", summaryFont: SANS, summaryFg: "together.text",
    linkFont: SANS, linkFg: "together.accent-2", radius: 20,
  },
  developer: {
    bg: "term.bg", nameFont: EN, nameSize: "24px", nameFg: "term.ink", shortFont: MONO, shortFg: "term.ok",
    titleFont: EN, titleFg: "term.ink", summaryFont: EN, summaryFg: "term.muted", linkFont: EN, linkFg: "term.ok", radius: 18,
  },
};

function door(mode: SectionMode, item: Item | undefined, baseUrl: string): string {
  const copy: Copy = sectionCopy(mode);
  const st = STYLES[mode];
  const name = `<h2${mark(mode)} style="margin:0;${dirCss(mode)}font-family:${st.nameFont};font-size:${st.nameSize};line-height:1.15;font-weight:700;color:${tone(st.nameFg)};">${esc(copy.name)}</h2><p${mark(mode)} style="margin:6px 0 0 0;${dirCss(mode)}font-family:${st.shortFont};font-size:15px;line-height:1.6;color:${tone(st.shortFg)};">${esc(copy.short)}</p>`;
  let itemHtml = "";
  if (item) {
    const href = safe(itemUrl(baseUrl, item));
    const style = `font-family:${st.titleFont};font-size:19px;line-height:1.3;font-weight:700;color:${tone(st.titleFg)};text-decoration:none;`;
    const title = href ? `<a href="${esc(href)}" style="${style}">${titleHtml(item.title, mode, item.lang)}</a>` : `<span style="${style}">${titleHtml(item.title, mode, item.lang)}</span>`;
    const summary = item.summary.trim().replace(/\s+/g, " ");
    itemHtml = `<p${itemMark(item.lang)} style="margin:0;${itemCss(item.lang)}">${title}</p>${summary ? `<p${itemMark(item.lang)} style="margin:6px 0 0 0;${itemCss(item.lang)}font-family:${st.summaryFont};font-size:15px;line-height:1.6;color:${tone(st.summaryFg)};">${esc(summary)}</p>` : ""}`;
  }
  const page = modePage(baseUrl, mode);
  const link = page
    ? `<p${mark(mode)} style="margin:14px 0 0 0;${dirCss(mode)}font-family:${st.linkFont};font-size:15px;line-height:1.5;font-weight:700;"><a href="${esc(page)}" style="color:${tone(st.linkFg)};text-decoration:underline;">${esc(copy.sectionLink)}</a></p>`
    : "";
  const wrap = "word-break:break-word;overflow-wrap:anywhere;";
  const outer = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;">`;
  const border = st.border ? `border:1.5px dashed ${tone(st.border)};` : "";
  let card: string;
  if (st.head) {
    card = `${outer}<tr><td bgcolor="${tone(st.head.bg)}"${mark(mode)} style="${wrap}background:${tone(st.head.bg)};border-radius:${st.radius}px ${st.radius}px 0 0;padding:20px 22px;${dirCss(mode)}">${name}</td></tr><tr><td bgcolor="${tone(st.bg)}"${mark(mode)} style="${wrap}background:${tone(st.bg)};border-radius:0 0 ${st.radius}px ${st.radius}px;padding:18px 22px 20px 22px;${dirCss(mode)}">${itemHtml}${link}</td></tr></table>`;
  } else {
    const rule = itemHtml ? tbl(mode, `<tr><td height="1" bgcolor="${tone(mode === "developer" ? "term.line" : "home.thread-dark")}" style="height:1px;line-height:1px;font-size:1px;background:${tone(mode === "developer" ? "term.line" : "home.thread-dark")};">&nbsp;</td></tr>`, "margin:16px 0;") : "";
    card = `${outer}<tr><td bgcolor="${tone(st.bg)}"${mark(mode)} style="${wrap}background:${tone(st.bg)};${border}border-radius:${st.radius}px;padding:22px;${dirCss(mode)}">${name}${rule}${itemHtml}${link}</td></tr></table>`;
  }
  return `<tr><td${mark(mode)} style="${dirCss(mode)}padding:0 0 18px 0;">${card}</td></tr>`;
}

/** The site's own order (getItems): newest first, a later part of a series first on the same date, then by slug. */
const bySiteOrder = (a: Item, b: Item): number =>
  b.publishedAt.localeCompare(a.publishedAt) || (b.series?.order ?? 0) - (a.series?.order ?? 0) || a.slug.localeCompare(b.slug);

/** Newest published item of a mode, by the same comparator the site uses. */
const newestOf = (items: Item[], mode: SectionMode): Item | undefined => items.filter((i) => i.mode === mode).sort(bySiteOrder)[0];

export function renderWelcomeMail(opts: { baseUrl: string; unsubscribeUrl: string; items: Item[]; now?: Date }): { subject: string; html: string; text: string } {
  const t = heT("notify.welcome");
  const d = heT("notify.digest");
  const heading = t("heading");
  const unsub = safe(opts.unsubscribeUrl);

  const lines: string[] = [heading, "", t("thanks"), t("schedule"), "", d("intro"), ""];
  for (const mode of ORDER) {
    const copy = sectionCopy(mode);
    lines.push(`== ${copy.name} ==`, copy.short);
    const item = newestOf(opts.items, mode);
    if (item) {
      lines.push(item.title);
      const summary = item.summary.trim();
      if (summary) lines.push(summary);
      const url = safe(itemUrl(opts.baseUrl, item));
      if (url) lines.push(url);
    }
    const page = modePage(opts.baseUrl, mode);
    if (page) lines.push(`${copy.sectionLink}: ${page}`);
    lines.push("");
  }
  lines.push(d("footer"));
  if (unsub) lines.push(`${d("unsubscribe")}: ${unsub}`);
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";

  const lead = `<tr><td dir="rtl" style="direction:rtl;text-align:right;padding:30px 8px 0 8px;word-break:break-word;overflow-wrap:anywhere;"><p dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:${DISP};font-size:24px;line-height:1.3;font-weight:700;color:${tone("home.text")};">${esc(t("thanks"))}</p><p dir="rtl" style="margin:8px 0 0 0;direction:rtl;text-align:right;font-family:${SERIF};font-size:18px;line-height:1.75;color:${tone("home.text")};">${esc(t("schedule"))}</p></td></tr>`;
  const doors = ORDER.map((mode) => door(mode, newestOf(opts.items, mode), opts.baseUrl)).join("");
  const rows = `${mailMasthead(opts.baseUrl, opts.now)}${mailTitleRow(heading)}${mailHeroRow(opts.baseUrl)}${lead}${mailIntroRow(opts.baseUrl, "24px 8px 32px 8px")}${doors}`;
  const html = mailDocument({ heading, preheader: t("preheader"), rows, footerPad: "0", unsubscribeUrl: opts.unsubscribeUrl });
  return { subject: mailSubject(t("event")), html, text };
}
