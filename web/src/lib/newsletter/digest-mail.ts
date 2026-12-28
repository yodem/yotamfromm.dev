// Sectioned weekly digest. Colours come from mail-palette.json (DESIGN.md light tokens); this file has no hex literals.
import type { Item } from "../schema";
import { heT, tFor } from "../../i18n/he";
import { allowedUrl, esc, mailSubject } from "../mail/layout";
import { MAIL_HERO } from "../../components/guide/characters";
import { readingMinutes } from "../paths";
import palette from "./mail-palette.json";

export type PaletteKey = keyof typeof palette;
export type SectionMode = "philosopher" | "together" | "developer";

export const ORDER: SectionMode[] = ["philosopher", "together", "developer"];
export const DISP = "'Frank Ruhl Libre','David Libre','Times New Roman',Georgia,serif";
export const SERIF = "'Noto Serif Hebrew','Frank Ruhl Libre','David Libre','Times New Roman',Georgia,serif";
export const SANS = "'Miriam Libre',Arial,Helvetica,sans-serif";
export const EN = "'Public Sans',Arial,Helvetica,sans-serif";
export const MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace";

export const tone = (key: PaletteKey) => palette[key];

/** Every text/background pair the digest HTML paints, as palette keys, for a contrast check. */
export const DIGEST_COLOUR_PAIRS: { mode: string; fg: PaletteKey; bg: PaletteKey }[] = [
  { mode: "home", fg: "home.text", bg: "home.bg" },
  { mode: "home", fg: "home.accent", bg: "home.bg" },
  { mode: "home", fg: "home.muted", bg: "home.bg" },
  { mode: "philosopher", fg: "philosopher.on-band", bg: "philosopher.band" },
  { mode: "philosopher", fg: "philosopher.on-accent", bg: "philosopher.band-deep" },
  { mode: "philosopher", fg: "philosopher.accent-2", bg: "home.bg" },
  { mode: "philosopher", fg: "philosopher.muted", bg: "home.bg" },
  { mode: "philosopher", fg: "philosopher.accent", bg: "home.bg" },
    { mode: "together", fg: "together.on-band", bg: "together.band" },
  { mode: "together", fg: "together.text", bg: "together.soft" },
  { mode: "together", fg: "together.accent-2", bg: "together.soft" },
  { mode: "together", fg: "together.on-band", bg: "together.accent" },
  { mode: "together", fg: "together.text", bg: "together.bg" },
  { mode: "together", fg: "together.muted", bg: "together.bg" },
  { mode: "together", fg: "together.accent-2", bg: "together.bg" },
  { mode: "developer", fg: "developer.text", bg: "developer.bg" },
  { mode: "developer", fg: "developer.muted", bg: "developer.bg" },
  { mode: "developer", fg: "developer.accent", bg: "developer.bg" },
  { mode: "developer", fg: "developer.on-accent", bg: "developer.accent" },
  { mode: "terminal", fg: "term.ink", bg: "term.bg" },
  { mode: "terminal", fg: "term.muted", bg: "term.bg" },
  { mode: "terminal", fg: "term.muted", bg: "term.bar" },
  { mode: "terminal", fg: "term.ok", bg: "term.bg" },
  { mode: "terminal", fg: "term.prompt", bg: "term.bg" },
  { mode: "terminal", fg: "term.bg", bg: "term.ok" },
];

/** Absolute URL of an item on the planned v3 routes (docs/interface-v3.md). */
export function itemUrl(baseUrl: string, i: Item): string {
  const base = baseUrl.replace(/\/+$/, "");
  const slug = encodeURIComponent(i.slug);
  switch (i.mode) {
    case "developer":
      return `${base}/developer/${i.type === "project" ? "projects" : "blog"}/${slug}/`;
    case "philosopher":
      return `${base}/philosopher/${i.type === "article" ? "articles" : "posts"}/${slug}/`;
    case "together":
      return `${base}/together/posts/${slug}/`;
  }
}

export const safe = (url: string): string | null => allowedUrl({ url, allowHttp: true });

/** Images: https always; http only on the site's own origin (a local preview), never on another host. */
export function imageUrl(baseUrl: string, src: string): string | null {
  try {
    const url = new URL(src, baseUrl);
    if (url.protocol === "https:") return url.toString();
    if (url.protocol === "http:" && url.origin === new URL(baseUrl).origin) return url.toString();
    return null;
  } catch {
    return null;
  }
}

export function modePage(baseUrl: string, mode: SectionMode): string | null {
  return safe(`${baseUrl.replace(/\/+$/, "")}/${mode}/`);
}

/** Hebrew inside the English section, English inside a Hebrew section. */
export function titleHtml(title: string, mode: SectionMode, lang: Item["lang"]): string {
  const safeTitle = esc(title);
  const hebrew = lang === "he" || /[\u0590-\u05FF]/.test(title);
  const english = lang === "en" || /[A-Za-z]/.test(title);
  const wrap = mode === "developer" ? hebrew : english;
  return wrap ? `<bdi>${safeTitle}</bdi>` : safeTitle;
}

function withTerm(text: string, term: string): string {
  const at = text.indexOf(term);
  if (at < 0) return esc(text);
  return `${esc(text.slice(0, at))}<bdi>${esc(term)}</bdi>${esc(text.slice(at + term.length))}`;
}

function sectionsOf(items: Item[]): { mode: SectionMode; items: Item[] }[] {
  return ORDER.map((mode) => ({ mode, items: items.filter((item) => item.mode === mode) })).filter((group) => group.items.length > 0);
}

export interface Copy {
  name: string;
  short: string;
  read: string;
  sectionLink: string;
  minutes: (n: number) => string;
}

export function sectionCopy(mode: SectionMode): Copy {
  if (mode === "developer") {
    const doors = tFor("en", "home.doors.developer");
    const digest = tFor("en", "notify.digest");
    return {
      name: doors("title"),
      short: doors("short"),
      read: digest("read"),
      sectionLink: digest("sectionLink", { name: doors("title") }),
      minutes: (n) => digest("minutes", { n }),
    };
  }
  const doors = heT(`home.doors.${mode}`);
  const name = doors("title");
  return {
    name,
    short: doors("short"),
    read: heT("notify.digest")("read"),
    sectionLink: heT("notify.digest")("sectionLink", { name }),
    minutes: (n) => heT("content")("readingTime", { count: n }),
  };
}

export const mark = (mode: SectionMode) => (mode === "developer" ? ' dir="ltr" lang="en"' : ' dir="rtl"');
// An item's own title/summary block follows the item's language, whatever the section chrome is.
export const itemMark = (lang: Item["lang"]) => (lang === "en" ? ' dir="ltr" lang="en"' : ' dir="rtl" lang="he"');
export const itemCss = (lang: Item["lang"]) => (lang === "en" ? "direction:ltr;text-align:left;" : "direction:rtl;text-align:right;");
// Physical direction inline: clients that strip <html>/<body> (Gmail) keep alignment and mixed-language order.
export const dirCss = (mode: SectionMode) => (mode === "developer" ? "direction:ltr;text-align:left;" : "direction:rtl;text-align:right;");

const hostOf = (baseUrl: string): string => {
  try {
    return new URL(baseUrl).host;
  } catch {
    return "";
  }
};


/** Presentation table with direction on the tag itself, for clients that strip <html>/<body>. */
export function tbl(mode: SectionMode, inner: string, extra = ""): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:collapse;${extra}">${inner}</table>`;
}

function pill(mode: SectionMode, href: string, label: string, bg: PaletteKey, fg: PaletteKey, border: PaletteKey, font: string, align: "left" | "right"): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${align}"${mark(mode)} style="${dirCss(mode)}border-collapse:separate;"><tr><td bgcolor="${tone(bg)}" style="background:${tone(bg)};border:1.5px solid ${tone(border)};border-radius:999px;"><a href="${esc(href)}" style="display:inline-block;padding:12px 26px;font-family:${font};font-size:15px;line-height:1.2;font-weight:700;color:${tone(fg)};text-decoration:none;border-radius:999px;">${esc(label)}</a></td></tr></table>`;
}

/** Reading time on one side, the featured pill button on the other. */
function metaRow(mode: SectionMode, minutes: string, metaFg: PaletteKey, font: string, button: string | null, far: "left" | "right"): string {
  return tbl(
    mode,
    `<tr><td valign="middle"${mark(mode)} style="${dirCss(mode)}font-family:${font};font-size:14px;line-height:1.5;color:${tone(metaFg)};padding-top:18px;">${esc(minutes)}</td>${button ? `<td valign="middle" align="${far}"${mark(mode)} style="direction:${mode === "developer" ? "ltr" : "rtl"};text-align:${far};padding-top:18px;">${button}</td>` : ""}</tr>`,
  );
}

function coverImg(mode: SectionMode, baseUrl: string, item: Item, width: number, radius: number, href: string | null): string {
  const cover = item.image ? imageUrl(baseUrl, item.image.src) : null;
  if (!cover || !item.image) return "";
  const tag = `<img src="${esc(cover)}" alt="${esc(item.image.alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;border-radius:${radius}px;">`;
  return href ? `<a href="${esc(href)}" style="text-decoration:none;">${tag}</a>` : tag;
}

interface FeaturedParts {
  cover: string;
  title: string;
  summary: string;
  meta: string;
}

function featuredParts(item: Item, mode: SectionMode, copy: Copy, baseUrl: string, o: { width: number; radius: number; titleFont: string; titleSize: string; titleFg: PaletteKey; summaryFont: string; summarySize: string; summaryFg: PaletteKey; metaFg: PaletteKey; metaFont: string; button: { bg: PaletteKey; fg: PaletteKey; border: PaletteKey; font: string; align: "left" | "right" } }): FeaturedParts {
  const href = safe(itemUrl(baseUrl, item));
  const summary = item.summary.trim();
  const titleHtmlStr = titleHtml(item.title, mode, item.lang);
  const title = href
    ? `<a href="${esc(href)}" style="font-family:${o.titleFont};font-size:${o.titleSize};line-height:1.2;font-weight:700;color:${tone(o.titleFg)};text-decoration:none;">${titleHtmlStr}</a>`
    : `<span style="font-family:${o.titleFont};font-size:${o.titleSize};line-height:1.2;font-weight:700;color:${tone(o.titleFg)};">${titleHtmlStr}</span>`;
  const button = href ? pill(mode, href, copy.read, o.button.bg, o.button.fg, o.button.border, o.button.font, o.button.align) : null;
  const cover = coverImg(mode, baseUrl, item, o.width, o.radius, href);
  return {
    cover: cover ? tbl(mode, `<tr><td${mark(mode)} style="${dirCss(mode)}padding-bottom:20px;">${cover}</td></tr>`) : "",
    title: `<p${itemMark(item.lang)} style="margin:0;${itemCss(item.lang)}">${title}</p>`,
    summary: summary ? `<p${itemMark(item.lang)} style="margin:10px 0 0 0;${itemCss(item.lang)}font-family:${o.summaryFont};font-size:${o.summarySize};line-height:1.7;color:${tone(o.summaryFg)};">${esc(summary)}</p>` : "",
    meta: metaRow(mode, copy.minutes(readingMinutes(item.body)), o.metaFg, o.metaFont, button, o.button.align),
  };
}

/** Non-featured items: the title is the link, plus one summary line. No button. */
function compactRows(items: Item[], mode: SectionMode, baseUrl: string, o: { titleFg: PaletteKey; summaryFg: PaletteKey; line: PaletteKey; titleFont: string; titleSize: string; bodyFont: string }): string {
  const rows = items
    .map((item) => {
      const href = safe(itemUrl(baseUrl, item));
      const summary = item.summary.trim().replace(/\s+/g, " ");
      const style = `font-family:${o.titleFont};font-size:${o.titleSize};line-height:1.3;font-weight:700;color:${tone(o.titleFg)};text-decoration:none;`;
      const heading = href ? `<a href="${esc(href)}" style="${style}">${titleHtml(item.title, mode, item.lang)}</a>` : `<span style="${style}">${titleHtml(item.title, mode, item.lang)}</span>`;
      const summaryHtml = summary ? `<p${itemMark(item.lang)} style="margin:6px 0 0 0;${itemCss(item.lang)}font-family:${o.bodyFont};font-size:15px;line-height:1.6;color:${tone(o.summaryFg)};">${esc(summary)}</p>` : "";
      return `<tr><td${itemMark(item.lang)} style="${itemCss(item.lang)}word-break:break-word;overflow-wrap:anywhere;padding:20px 6px;border-bottom:1px solid ${tone(o.line)};"><p${itemMark(item.lang)} style="margin:0;${itemCss(item.lang)}">${heading}</p>${summaryHtml}</td></tr>`;
    })
    .join("");
  return rows ? `<tr><td${mark(mode)} style="${dirCss(mode)}padding:8px 8px 0 8px;">${tbl(mode, rows)}</td></tr>` : "";
}

function sectionLinkRow(mode: SectionMode, baseUrl: string, copy: Copy, fg: PaletteKey, font: string): string {
  const page = modePage(baseUrl, mode);
  const link = page ? `<a href="${esc(page)}" style="color:${tone(fg)};text-decoration:none;">${esc(copy.sectionLink)}</a>` : esc(copy.sectionLink);
  return `<tr><td${mark(mode)} style="${dirCss(mode)}padding:18px 8px 48px 8px;"><p${mark(mode)} style="margin:0;${dirCss(mode)}font-family:${font};font-size:15px;line-height:1.5;font-weight:700;">${page ? link : ""}</p></td></tr>`;
}

function sectionHead(mode: SectionMode, copy: Copy, font: string, subFont: string, fg: PaletteKey): string {
  return `<h2${mark(mode)} style="margin:0;${dirCss(mode)}font-family:${font};font-size:38px;line-height:1.1;font-weight:700;color:${tone(fg)};">${esc(copy.name)}</h2><p${mark(mode)} style="margin:8px 0 0 0;${dirCss(mode)}font-family:${subFont};font-size:15px;line-height:1.6;color:${tone(fg)};">${esc(copy.short)}</p>`;
}

function philosopherSection(items: Item[], baseUrl: string): string {
  const mode: SectionMode = "philosopher";
  const copy = sectionCopy(mode);
  const f = featuredParts(items[0], mode, copy, baseUrl, {
    width: 476, radius: 16, titleFont: DISP, titleSize: "30px", titleFg: "philosopher.on-band",
    summaryFont: SERIF, summarySize: "17px", summaryFg: "philosopher.on-band", metaFg: "philosopher.on-band", metaFont: SANS,
    button: { bg: "philosopher.band-deep", fg: "philosopher.on-accent", border: "home.thread-dark", font: SANS, align: "left" },
  });
  const rule = tbl(mode, `<tr><td height="1" bgcolor="${tone("home.thread-dark")}" style="height:1px;line-height:1px;font-size:1px;background:${tone("home.thread-dark")};">&nbsp;</td></tr>`, "margin:20px 0 22px 0;");
  const inner = `${sectionHead(mode, copy, DISP, SANS, "philosopher.on-band")}${rule}${f.cover}${f.title}${f.summary}${f.meta}`;
  const band = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;"><tr><td bgcolor="${tone("philosopher.band-deep")}" style="background:${tone("philosopher.band-deep")};border-radius:26px;padding:0 0 0 10px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;"><tr><td bgcolor="${tone("philosopher.band")}"${mark(mode)} style="background:${tone("philosopher.band")};border-radius:26px;padding:12px;${dirCss(mode)}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;"><tr><td${mark(mode)} style="word-break:break-word;overflow-wrap:anywhere;border:1.5px dashed ${tone("home.thread-dark")};border-radius:18px;padding:26px 22px;${dirCss(mode)}">${inner}</td></tr></table></td></tr></table></td></tr></table>`;
  return `<tr><td${mark(mode)} style="${dirCss(mode)}">${band}</td></tr>${compactRows(items.slice(1), mode, baseUrl, { titleFg: "philosopher.accent-2", summaryFg: "philosopher.muted", line: "philosopher.line", titleFont: DISP, titleSize: "20px", bodyFont: SANS })}${sectionLinkRow(mode, baseUrl, copy, "philosopher.accent", SANS)}`;
}

function togetherSection(items: Item[], baseUrl: string): string {
  const mode: SectionMode = "together";
  const copy = sectionCopy(mode);
  const f = featuredParts(items[0], mode, copy, baseUrl, {
    width: 500, radius: 16, titleFont: DISP, titleSize: "28px", titleFg: "together.text",
    summaryFont: SANS, summarySize: "16px", summaryFg: "together.text", metaFg: "together.accent-2", metaFont: SANS,
    button: { bg: "together.accent", fg: "together.on-band", border: "together.accent", font: SANS, align: "left" },
  });
  const head = `<tr><td bgcolor="${tone("together.band")}"${mark(mode)} style="background:${tone("together.band")};border-radius:26px 26px 0 0;padding:28px 30px 26px 30px;${dirCss(mode)}">${sectionHead(mode, copy, DISP, SANS, "together.on-band")}</td></tr>`;
  const seam = `<tr><td bgcolor="${tone("together.soft")}" style="background:${tone("together.soft")};padding:0;font-size:0;line-height:0;border-top:4px solid ${tone("together.thread")};">${tbl(mode, `<tr><td style="border-top:2px dashed ${tone("together.thread")};height:6px;line-height:6px;font-size:1px;">&nbsp;</td></tr>`)}</td></tr>`;
  const body = `<tr><td bgcolor="${tone("together.soft")}"${mark(mode)} style="word-break:break-word;overflow-wrap:anywhere;background:${tone("together.soft")};border-radius:0 0 26px 26px;padding:16px 30px 30px 30px;${dirCss(mode)}">${f.cover}${f.title}${f.summary}${f.meta}</td></tr>`;
  const card = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;">${head}${seam}${body}</table>`;
  return `<tr><td${mark(mode)} style="${dirCss(mode)}">${card}</td></tr>${compactRows(items.slice(1), mode, baseUrl, { titleFg: "together.text", summaryFg: "together.muted", line: "together.line", titleFont: DISP, titleSize: "20px", bodyFont: SANS })}${sectionLinkRow(mode, baseUrl, copy, "together.accent-2", SANS)}`;
}

function developerSection(items: Item[], baseUrl: string): string {
  const mode: SectionMode = "developer";
  const copy = sectionCopy(mode);
  const f = featuredParts(items[0], mode, copy, baseUrl, {
    width: 504, radius: 12, titleFont: EN, titleSize: "25px", titleFg: "term.ink",
    summaryFont: EN, summarySize: "16px", summaryFg: "term.muted", metaFg: "term.muted", metaFont: MONO,
    button: { bg: "term.ok", fg: "term.bg", border: "term.ok", font: EN, align: "right" },
  });
  const dot = (c: PaletteKey) => `<span style="color:${tone(c)};font-size:16px;">&#9679;</span>`;
  const bar = `<tr><td bgcolor="${tone("term.bar")}"${mark(mode)} style="background:${tone("term.bar")};border-radius:22px 22px 0 0;border-bottom:1px solid ${tone("term.line")};padding:14px 22px;${dirCss(mode)}font-family:${MONO};font-size:13px;color:${tone("term.muted")};">${dot("term.del")}&nbsp;${dot("term.prompt")}&nbsp;${dot("term.ok")}&nbsp;&nbsp;&nbsp;${esc(hostOf(baseUrl))}/developer</td></tr>`;
  const head = `<h2${mark(mode)} style="margin:0;${dirCss(mode)}font-family:${EN};font-size:34px;line-height:1.1;font-weight:800;color:${tone("term.ink")};">${esc(copy.name)}</h2><p${mark(mode)} style="margin:10px 0 22px 0;${dirCss(mode)}font-family:${MONO};font-size:14px;line-height:1.6;color:${tone("term.ok")};"><span style="color:${tone("term.prompt")};">$</span> ${esc(copy.short)}</p>`;
  const body = `<tr><td bgcolor="${tone("term.bg")}"${mark(mode)} style="word-break:break-word;overflow-wrap:anywhere;background:${tone("term.bg")};border-radius:0 0 22px 22px;padding:26px 28px 30px 28px;${dirCss(mode)}">${head}${f.cover}${f.title}${f.summary}${f.meta}</td></tr>`;
  const term = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${mark(mode)} style="${dirCss(mode)}width:100%;border-collapse:separate;">${bar}${body}</table>`;
  return `<tr><td${mark(mode)} style="${dirCss(mode)}">${term}</td></tr>${compactRows(items.slice(1), mode, baseUrl, { titleFg: "developer.text", summaryFg: "developer.muted", line: "developer.line", titleFont: EN, titleSize: "18px", bodyFont: EN })}${sectionLinkRow(mode, baseUrl, copy, "developer.accent", EN)}`;
}

function sectionHtml(mode: SectionMode, items: Item[], baseUrl: string): string {
  if (mode === "philosopher") return philosopherSection(items, baseUrl);
  if (mode === "together") return togetherSection(items, baseUrl);
  return developerSection(items, baseUrl);
}

function sectionText(mode: SectionMode, items: Item[], baseUrl: string, lines: string[]) {
  const copy = sectionCopy(mode);
  lines.push(`== ${copy.name} ==`, copy.short);
  for (const item of items) {
    lines.push(item.title);
    const summary = item.summary.trim();
    if (summary) lines.push(summary);
    const url = safe(itemUrl(baseUrl, item));
    if (url) lines.push(url);
    lines.push("");
  }
  const page = modePage(baseUrl, mode);
  if (page) lines.push(`${copy.sectionLink}: ${page}`, "");
}

/** Masthead row: the author's name (a link home) on one side, the date on the other. Shared with the welcome mail. */
export function mailMasthead(baseUrl: string, now: Date | undefined): string {
  const t = heT("notify.digest");
  const date = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" }).format(now ?? new Date());
  const home = safe(`${baseUrl.replace(/\/+$/, "")}/`);
  const author = t("author");
  const nameHtml = home ? `<a href="${esc(home)}" style="color:${tone("home.text")};text-decoration:none;">${esc(author)}</a>` : esc(author);
  return `<tr><td ${RTL}padding:0 4px 22px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${RTL}width:100%;border-collapse:collapse;"><tr><td ${RTL}font-family:${DISP};font-size:20px;font-weight:700;color:${tone("home.text")};">${nameHtml}</td><td align="left" dir="rtl" style="direction:rtl;text-align:left;font-family:${SANS};font-size:13px;color:${tone("home.muted")};">${esc(date)}</td></tr></table></td></tr>`;
}

const RTL = 'dir="rtl" style="direction:rtl;text-align:right;';

export function mailTitleRow(heading: string): string {
  return `<tr><td ${RTL}padding:0 4px 22px 4px;text-align:center;"><h1 dir="rtl" style="margin:0;direction:rtl;text-align:center;font-family:${DISP};font-size:44px;line-height:1.1;font-weight:700;color:${tone("home.text")};">${esc(heading)}</h1></td></tr>`;
}

export function mailHeroRow(baseUrl: string): string {
  const heroSrc = MAIL_HERO ? imageUrl(baseUrl, MAIL_HERO.src) : null;
  return heroSrc
    ? `<tr><td ${RTL}"><img src="${esc(heroSrc)}" alt="${esc(heT("notify.digest")("heroAlt"))}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:22px;"></td></tr>`
    : "";
}

/** The portrait beside the approved intro. `padding` is the row's own padding (the digest and the welcome differ). */
export function mailIntroRow(baseUrl: string, padding = "24px 8px 40px 8px"): string {
  const t = heT("notify.digest");
  const portraitSrc = imageUrl(baseUrl, "/media/me/yotam.webp");
  const portrait = portraitSrc
    ? `<td width="118" valign="middle" ${RTL}width:118px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" ${RTL}border-collapse:separate;"><tr><td dir="rtl" width="112" style="width:112px;border:3px solid ${tone("philosopher.soft")};border-radius:18px;overflow:hidden;font-size:0;line-height:0;"><img src="${esc(portraitSrc)}" alt="${esc(t("portraitAlt"))}" width="112" height="140" style="display:block;width:100%;max-width:112px;height:auto;border:0;border-radius:15px;"></td></tr></table></td><td width="20" style="width:20px;font-size:0;line-height:0;">&nbsp;</td>`
    : "";
  return `<tr><td ${RTL}padding:${padding};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${RTL}width:100%;border-collapse:collapse;"><tr>${portrait}<td valign="middle" ${RTL}word-break:break-word;overflow-wrap:anywhere;font-family:${SERIF};font-size:18px;line-height:1.75;color:${tone("home.text")};">${withTerm(t("intro"), "Full Stack")}</td></tr></table></td></tr>`;
}

/** The whole HTML document around the rows: preheader, the 560px column, the footer line and the unsubscribe link. */
export function mailDocument(o: { heading: string; preheader: string; rows: string; footerPad: string; unsubscribeUrl: string }): string {
  const t = heT("notify.digest");
  const unsub = safe(o.unsubscribeUrl);
  const unsubHtml = unsub
    ? `<p style="margin:0;font-size:13px;line-height:1.6;"><a href="${esc(unsub)}" style="color:${tone("home.accent")};text-decoration:underline;">${esc(t("unsubscribe"))}</a></p>`
    : "";
  return `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.heading)}</title></head><body dir="rtl" style="direction:rtl;margin:0;background:${tone("home.bg")};color:${tone("home.text")};font-family:${SERIF};font-size:16px;line-height:1.55;"><span style="display:none;overflow:hidden;line-height:0;max-height:0;opacity:0;">${esc(o.preheader)}</span><table role="presentation" width="100%" dir="rtl" style="direction:rtl;text-align:right;background:${tone("home.bg")};border-collapse:collapse;"><tr><td dir="rtl" style="padding:28px 16px 40px 16px;background:${tone("home.bg")};direction:rtl;text-align:right;"><!--[if mso]><table role="presentation" width="560" align="center" dir="rtl" cellpadding="0" cellspacing="0" border="0"><tr><td dir="rtl"><![endif]--><table role="presentation" width="560" align="center" dir="rtl" style="direction:rtl;text-align:right;width:100%;max-width:560px;table-layout:fixed;margin:0 auto;border-collapse:collapse;">${o.rows}<tr><td dir="rtl" style="padding:${o.footerPad} 8px 0 8px;border-top:1px solid ${tone("home.line")};direction:rtl;text-align:right;"><p style="margin:28px 0 6px 0;font-size:13px;line-height:1.6;color:${tone("home.muted")};">${esc(t("footer"))}</p>${unsubHtml}</td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
}

export function renderDigestMail(items: Item[], opts: { baseUrl: string; unsubscribeUrl: string; now?: Date }): { subject: string; html: string; text: string } {
  const t = heT("notify.digest");
  const groups = sectionsOf(items);
  const top = groups[0]?.items[0];
  const subject = !top
    ? mailSubject(t("event"))
    : mailSubject(t("event"), items.length === 1 ? top.title : t("subjectMore", { title: top.title, n: items.length - 1 }));
  const heading = t("heading");
  const intro = t("intro");
  const footer = t("footer");
  const unsubscribe = t("unsubscribe");
  const featured = groups.map((group) => group.items[0].title);
  const preheader = featured.length ? t("preheader", { titles: featured.join(" · ") }) : heading;
  const unsub = safe(opts.unsubscribeUrl);

  const lines: string[] = [heading, "", intro, ""];
  for (const group of groups) sectionText(group.mode, group.items, opts.baseUrl, lines);
  lines.push(footer);
  if (unsub) lines.push(`${unsubscribe}: ${unsub}`);
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";

  const sections = groups.map((group) => sectionHtml(group.mode, group.items, opts.baseUrl)).join("");
  const rows = `${mailMasthead(opts.baseUrl, opts.now)}${mailTitleRow(heading)}${mailHeroRow(opts.baseUrl)}${mailIntroRow(opts.baseUrl)}${sections}`;
  const html = mailDocument({ heading, preheader, rows, footerPad: groups.length ? "0" : "16px", unsubscribeUrl: opts.unsubscribeUrl });

  return { subject, html, text };
}
