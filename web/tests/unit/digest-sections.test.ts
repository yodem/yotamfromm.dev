import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "../../src/lib/schema";
import { renderDigest } from "../../src/lib/newsletter/digest";
import { DIGEST_COLOUR_PAIRS } from "../../src/lib/newsletter/digest-mail";
import palette from "../../src/lib/newsletter/mail-palette.json";
import { MAIL_HERO } from "../../src/components/guide/characters";
import he from "../../messages/he.json";
import en from "../../messages/en.json";

const BASE = "https://yotamfromm.dev";
const UNSUBSCRIBE = `${BASE}/api/newsletter/unsubscribe/?token=test`;
const item = (over: Partial<Item> = {}): Item => ({
  mode: "philosopher",
  type: "post",
  slug: "phil-one",
  title: "כותרת ראשונה",
  summary: "תקציר קצר",
  category: "כללי",
  tags: [],
  lang: "he",
  status: "published",
  publishedAt: "2026-11-17",
  comments: true,
  sample: true,
  body: "מילים לקריאה",
  ...over,
});
const render = (items: Item[]) => renderDigest(items, { baseUrl: BASE, unsubscribeUrl: UNSUBSCRIBE });
const heDigest = he.notify.digest;
const enDigest = en.notify.digest;
const enDoorTitle = en.home.doors.developer.title;
const door = (mode: "philosopher" | "together" | "developer") => he.home.doors[mode];
const sectionLink = (mode: "philosopher" | "together") => heDigest.sectionLink.replace("{name}", door(mode).title);
const visibleText = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const count = (text: string, needle: string) => text.split(needle).length - 1;

beforeEach(() => vi.stubEnv("SITE_URL", BASE));
afterEach(() => vi.unstubAllEnvs());

describe("sectioned weekly digest", () => {
  it("orders sections philosopher, together, developer regardless of input order", () => {
    const { html } = render([
      item({ mode: "developer", slug: "dev", title: "Developer title", lang: "en" }),
      item({ mode: "together", slug: "together", title: "יחד" }),
      item({ mode: "philosopher", slug: "phil", title: "פילוסופיה" }),
    ]);
    const indexes = [door("philosopher").title, door("together").title, door("developer").title].map((title) => html.indexOf(`>${title}</h2>`));
    expect(indexes[0]).toBeGreaterThan(-1);
    expect(indexes[1]).toBeGreaterThan(indexes[0]);
    expect(indexes[2]).toBeGreaterThan(indexes[1]);
  });

  it("omits a mode with no items and its section link", () => {
    const { html } = render([item({ mode: "philosopher" })]);
    expect(html).not.toContain(door("together").title);
    expect(html).not.toContain(door("developer").title);
    expect(html).not.toContain(sectionLink("together"));
    expect(html).not.toContain(enDigest.sectionLink.replace("{name}", enDoorTitle));
  });

  it("includes the translated intro once in visible HTML and text", () => {
    const { html, text } = render([]);
    expect(count(visibleText(html), heDigest.intro)).toBe(1);
    expect(count(text, heDigest.intro)).toBe(1);
  });

  it("renders a featured image at its absolute media URL with escaped alt text", () => {
    const { html } = render([item({ image: { src: "/media/phil-one/cover.webp", alt: 'עטיפה "יפה" & מיוחדת', prompt: "test", provider: "manual" } })]);
    expect(html).toContain('<img src="https://yotamfromm.dev/media/phil-one/cover.webp"');
    expect(html).toContain('alt="עטיפה &quot;יפה&quot; &amp; מיוחדת"');
  });

  it("shows a featured item without an image, including title, button and reading time", () => {
    const { html } = render([item({ title: "בלי תמונה" })]);
    expect(count(html, "<img")).toBe(2); // masthead picture and portrait only, no cover
    expect(html).toContain("בלי תמונה");
    expect(html).toContain(heDigest.read);
    expect(html).toMatch(/דק(ת|ות)\s*קריאה/);
  });

  it("gives only the first item in a section a cover and button", () => {
    const { html } = render([
      item({ slug: "one", image: { src: "/one.webp", alt: "one", prompt: "test", provider: "manual" } }),
      item({ slug: "two", title: "שניים" }),
      item({ slug: "three", title: "שלושה" }),
    ]);
    expect(count(html, "<img")).toBe(3); // masthead picture, portrait, one cover
    expect(count(html, heDigest.read)).toBe(1);
  });

  it("links each present section to its mode route with the translated section link", () => {
    const { html } = render([
      item({ slug: "p" }), item({ mode: "together", slug: "t" }), item({ mode: "developer", slug: "d", lang: "en" }),
    ]);
    expect(html).toContain(`href="${BASE}/philosopher/"`);
    expect(html).toContain(sectionLink("philosopher"));
    expect(html).toContain(`href="${BASE}/together/"`);
    expect(html).toContain(sectionLink("together"));
    expect(html).toContain(`href="${BASE}/developer/"`);
    expect(html).toContain(enDigest.sectionLink.replace("{name}", enDoorTitle));
  });

  it("renders the developer section in English LTR within a Hebrew RTL document", () => {
    const { html } = render([item({ mode: "developer", slug: "dev", lang: "en", title: "Developer title" })]);
    expect(html).toContain('<html dir="rtl" lang="he">');
    expect(html).toContain('dir="ltr" lang="en"');
    expect(html).toContain(enDigest.read);
    expect(html).toContain(enDigest.sectionLink.replace("{name}", enDoorTitle));
    expect(html).toContain("min read");
  });

  it("keeps direction on the body, every table and the developer section for clients that strip the html wrapper", () => {
    const { html } = render([
      item({ mode: "philosopher", slug: "phil", title: "פילוסופיה" }),
      item({ mode: "together", slug: "together", title: "יחד" }),
      item({ mode: "developer", slug: "dev", title: "Developer title", lang: "en" }),
    ]);
    expect(html).toMatch(/<body dir="rtl" style="direction:rtl;/);
    const tables = html.replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/g, "").match(/<table\b[^>]*>/g) ?? [];
    expect(tables.length).toBeGreaterThan(3);
    for (const tag of tables) expect(tag).toMatch(/ dir="(rtl|ltr)"/);
    const developer = tables.filter((tag) => tag.includes('dir="ltr"'));
    expect(developer.length).toBeGreaterThan(0);
    for (const tag of developer) expect(tag).toContain("direction:ltr;text-align:left;");
    const hebrew = tables.filter((tag) => tag.includes('dir="rtl"'));
    expect(hebrew.length).toBeGreaterThan(developer.length);
    for (const tag of hebrew) expect(tag).toContain("direction:rtl;text-align:right;");
    expect(html).toContain('dir="ltr" lang="en"');
  });

  it("gives the modes distinct heading composition and background colours", () => {
    const { html } = render([
      item(), item({ mode: "together", slug: "t", title: "יחד" }), item({ mode: "developer", slug: "d", title: "Developer", lang: "en" }),
    ]);
    const h2Style = (title: string) => {
      const at = html.indexOf(`>${title}</h2>`);
      const start = html.lastIndexOf("<h2", at);
      return html.slice(start, at);
    };
    const titles = [door("philosopher").title, door("together").title, door("developer").title];
    const fonts = titles.map((title) => h2Style(title).match(/font-family:([^;]+);/)?.[1]);
    expect(fonts[0]).toContain("Frank Ruhl Libre");
    expect(fonts[0]).toContain("serif");
    expect(fonts[2]).toContain("Public Sans");
    expect(fonts[2]).not.toBe(fonts[0]);
    expect(html).toContain(`background:${palette["philosopher.band"]};`);
    expect(html).toContain(`background:${palette["philosopher.band-deep"]};`);
    expect(html).toContain(`background:${palette["together.band"]};`);
    expect(html).toContain(`background:${palette["together.soft"]};`);
    expect(html).toContain(`background:${palette["term.bg"]};`);
    expect(html).toContain(`background:${palette["term.bar"]};`);
    const devStart = html.indexOf(`>${door("developer").title}</h2>`);
    expect(html.slice(devStart, html.indexOf(UNSUBSCRIBE, devStart))).toContain("monospace");
  });

  it("gives only the featured item a button and makes other titles the link, with no button", () => {
    const items = (mode: "philosopher" | "together" | "developer", lang: Item["lang"]) => [
      item({ mode, lang, slug: `${mode}-a`, title: `${mode} first` }),
      item({ mode, lang, slug: `${mode}-b`, title: `${mode} second`, summary: "שורת תקציר שנייה" }),
      item({ mode, lang, slug: `${mode}-c`, title: `${mode} third` }),
    ];
    for (const [mode, lang, label] of [["philosopher", "he", heDigest.read], ["together", "he", heDigest.read], ["developer", "en", enDigest.read]] as const) {
      const { html } = render(items(mode, lang));
      expect(count(html, `>${label}</a>`), mode).toBe(1);
      expect(html, mode).toMatch(new RegExp(`<a href="[^"]*/${mode}-b/"[^>]*>(<bdi>)?${mode} second`));
      expect(html, mode).toContain("שורת תקציר שנייה");
    }
  });

  it("renders the masthead picture and Yotam's portrait with absolute https URLs and alt text", () => {
    const { html } = render([]);
    expect(html).toContain(`<img src="${BASE}${MAIL_HERO!.src}"`);
    expect(html).toContain(`alt="${heDigest.heroAlt}"`);
    expect(html).toContain(`<img src="${BASE}/media/me/yotam.webp"`);
    expect(html).toContain(`alt="${heDigest.portraitAlt}"`);
    const portraitAt = html.indexOf("/media/me/yotam.webp");
    const cell = html.slice(html.lastIndexOf("<td", html.lastIndexOf("<img", portraitAt)), portraitAt);
    expect(cell).toContain("border-radius:18px");
    expect(cell).toContain(`border:3px solid ${palette["philosopher.soft"]}`);
    expect(html).toContain('width="112" height="140"');
  });

  it("derives the masthead date from the run date", () => {
    const { html } = renderDigest([], { baseUrl: BASE, unsubscribeUrl: UNSUBSCRIBE, now: new Date("2026-11-18T09:00:00Z") });
    expect(html).toContain("18 בנובמבר 2026");
  });

  it("builds stable weekly subjects from the first philosopher item and matches the host pattern", () => {
    const one = render([item({ title: "יחיד" })]).subject;
    const many = render([
      item({ slug: "p", title: "הראשון", publishedAt: "2026-11-01" }),
      item({ mode: "developer", slug: "newer", title: "Newest developer", lang: "en", publishedAt: "2026-11-18" }),
      item({ mode: "together", slug: "t", title: "יחד" }),
    ]).subject;
    const empty = render([]).subject;
    expect(one).toBe(`[yotamfromm.dev] ${heDigest.event}: יחיד`);
    expect(many).toContain("הראשון ועוד 2");
    expect(empty).toBe(`[yotamfromm.dev] ${heDigest.event}`);
    for (const subject of [one, many, empty]) expect(subject).toMatch(/^\[yotamfromm\.dev\] [^:]+(: .+)?$/);
  });

  it("places a hidden preheader as the first element in the body", () => {
    const { html } = render([]);
    expect(html).toMatch(/<body[^>]*>\s*<span style="display:none/);
  });

  it("includes item URLs in section order and the unsubscribe URL in the text twin", () => {
    const { text } = render([
      item({ slug: "dev", mode: "developer", lang: "en" }),
      item({ slug: "together", mode: "together" }),
      item({ slug: "phil", mode: "philosopher" }),
    ]);
    const urls = [
      `${BASE}/philosopher/posts/phil/`,
      `${BASE}/together/posts/together/`,
      `${BASE}/developer/blog/dev/`,
    ];
    expect(text).toContain(UNSUBSCRIBE);
    expect(urls.every((url) => text.includes(url))).toBe(true);
    expect(text.indexOf(urls[0])).toBeLessThan(text.indexOf(urls[1]));
    expect(text.indexOf(urls[1])).toBeLessThan(text.indexOf(urls[2]));
  });

  it("escapes hostile titles, summaries and image alt text", () => {
    const { html } = render([item({
      title: "<script>x</script>",
      summary: 'a <b>"x"</b> & y',
      image: { src: "/cover.webp", alt: '"><img onerror=1>', prompt: "test", provider: "manual" },
    })]);
    expect(html).toContain("&lt;script&gt;x&lt;/script&gt;");
    expect(html).toContain("a &lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; y");
    expect(html).toContain("&lt;img onerror=1&gt;");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img onerror");
  });

  it("uses inline styles only and constrains the inner container", () => {
    const { html } = render([]);
    expect(html).not.toMatch(/<style|<link/i);
    expect(html).toContain("max-width:560px");
  });

  it("is Gmail-safe: emits no logical CSS properties in any of the three modes", () => {
    const { html } = render([
      item(), item({ slug: "p2", title: "שני" }),
      item({ mode: "together", slug: "t", title: "יחד" }), item({ mode: "together", slug: "t2", title: "יחד שני" }),
      item({ mode: "developer", slug: "d", title: "Developer", lang: "en" }), item({ mode: "developer", slug: "d2", title: "Dev two", lang: "en" }),
    ]);
    expect(html).not.toMatch(/padding-block|padding-inline|margin-block|margin-inline|border-block|border-inline|inset-block|inset-inline|max-inline-size|min-inline-size|inline-size|block-size/);
  });

  it("keeps every mail palette value in the first DESIGN.md CSS token block", () => {
    const design = readFileSync(join(__dirname, "../../../DESIGN.md"), "utf8");
    const css = design.match(/```css\s*([\s\S]*?)```/)?.[1] ?? "";
    for (const value of Object.values(palette)) expect(css.toLowerCase()).toContain(value.toLowerCase());
  });

  it("keeps every digest colour pair at accessible WCAG contrast", () => {
    const luminance = (hex: string) => {
      const channels = hex.match(/[0-9a-f]{2}/gi)!.map((part) => parseInt(part, 16) / 255);
      const [r, g, b] = channels.map((c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const pair of DIGEST_COLOUR_PAIRS) {
      const fg = luminance(palette[pair.fg]);
      const bg = luminance(palette[pair.bg]);
      const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      expect(ratio, `${pair.mode}: ${pair.fg} on ${pair.bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  describe("follow-ups", () => {
    const cover = (src: string): Partial<Item> => ({ image: { src, alt: "alt", prompt: "test", provider: "manual" } });
    const renderAt = (items: Item[], baseUrl: string) => renderDigest(items, { baseUrl, unsubscribeUrl: `${baseUrl}/u` });

    it("shows the run date in the masthead for renders and previews", async () => {
      const now = new Date("2026-10-25T09:00:00Z");
      expect(renderDigest([], { baseUrl: BASE, unsubscribeUrl: UNSUBSCRIBE, now }).html).toContain("25 באוקטובר 2026");
      const { buildDigestPreview } = await import("../../src/lib/newsletter/preview");
      const p = buildDigestPreview([item({ publishedAt: "2026-10-24" })], now, BASE);
      expect(p.count).toBeGreaterThan(0);
      expect("html" in p && p.html).toContain("25 באוקטובר 2026");
    });

    it("follows item.lang for title and summary direction in every section", () => {
      const dev = render([item({ mode: "developer", slug: "d", title: "Hebrew dev", summary: "תקציר עברי", lang: "he" })]).html;
      expect(dev).toMatch(/<p dir="rtl" lang="he" style="margin:0;direction:rtl;text-align:right;">/);
      expect(dev).toMatch(/<p dir="rtl" lang="he" style="margin:10px 0 0 0;direction:rtl;text-align:right;/);
      expect(dev).toContain('<h2 dir="ltr" lang="en"');
      const en = render([item({ mode: "developer", slug: "d", title: "English dev", summary: "English summary", lang: "en" })]).html;
      expect(en).toMatch(/<p dir="ltr" lang="en" style="margin:0;direction:ltr;text-align:left;">/);
      const heSection = render([item({ title: "English in Hebrew", summary: "Some english", lang: "en" })]).html;
      expect(heSection).toMatch(/<p dir="ltr" lang="en" style="margin:0;direction:ltr;text-align:left;">/);
      const compact = render([item({ slug: "a" }), item({ slug: "b", title: "Second", lang: "en" })]).html;
      expect(compact).toMatch(/<td dir="ltr" lang="en" style="direction:ltr;text-align:left;word-break/);
    });

    it("wraps the 560px table in an MSO fixed-width conditional", () => {
      const { html } = render([]);
      expect(html).toContain('<!--[if mso]><table role="presentation" width="560" align="center" dir="rtl" cellpadding="0" cellspacing="0" border="0"><tr><td dir="rtl"><![endif]-->');
      expect(html).toContain("<!--[if mso]></td></tr></table><![endif]-->");
    });

    it("keeps http images only on the site's own origin", () => {
      expect(renderAt([item(cover("http://evil.example/c.webp"))], BASE).html).not.toContain("evil.example");
      expect(count(renderAt([item(cover("http://evil.example/c.webp"))], BASE).html, "<img")).toBe(2);
      for (const src of ["javascript:alert(1)", "data:image/png;base64,AAAA", "http://[bad"]) {
        const { html } = renderAt([item(cover(src))], BASE);
        expect(html, src).not.toContain("javascript:");
        expect(html, src).not.toContain("data:image");
        expect(count(html, "<img"), src).toBe(2);
      }
      const local = renderAt([item(cover("/media/x/c.webp"))], "http://localhost");
      expect(local.html).toContain('<img src="http://localhost/media/x/c.webp"');
      expect(count(local.html, "<img")).toBe(3);
      expect(count(renderAt([item(cover("http://evil.example/c.webp"))], "http://localhost").html, "<img")).toBe(2);
    });

    it("escapes an ampersand in a cover query", () => {
      const { html } = render([item(cover("https://img.example/c.webp?a=1&b=2"))]);
      expect(html).toContain('<img src="https://img.example/c.webp?a=1&amp;b=2"');
    });
  });
});
