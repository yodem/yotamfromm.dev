// r8 G4a (R-TE-12): the main content is in the server HTML. The `request` fixture runs no JavaScript, so what it
// fetches is exactly what a crawler or an agent without a browser sees: one route of every type, each with its
// title, its single H1, its first paragraph and (on items) its byline, a <time> with the publication date.
import { expect, test } from "@playwright/test";
import { getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { kinds } from "./from-content";

const published = getPublished();
const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (html: string) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const titleOf = (html: string) => decode(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? "");
const h1s = (html: string) => [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]));
/** The first prose paragraph of an item body, as plain text (links and emphasis flattened). */
const firstParagraph = (body: string): string => {
  const para = body.split(/\n{2,}/).map((p) => p.trim()).find((p) => /^[\p{L}]/u.test(p) && !p.startsWith("|"));
  return (para ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").slice(0, 40).trim();
};

const staticRoutes: { path: string; h1: RegExp | null }[] = [
  { path: "/", h1: null },
  { path: "/about/", h1: null },
  { path: "/contact/", h1: null },
  { path: "/privacy/", h1: null },
  { path: "/developer/", h1: null },
  { path: "/developer/cv/", h1: null },
  { path: "/developer/projects/", h1: null },
  { path: "/together/", h1: null },
  { path: "/philosopher/", h1: null },
];

for (const r of staticRoutes) {
  test(`no JS, ${r.path}: title, one H1 and a first paragraph are in the server HTML`, async ({ request }) => {
    const res = await request.get(r.path);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(titleOf(html).length).toBeGreaterThan(0);
    const heads = h1s(html);
    expect(heads, "exactly one H1").toHaveLength(1);
    expect(heads[0].length).toBeGreaterThan(0);
    const main = /<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
    // the first real paragraph (a short label such as a date or a tag is not one)
    const paras = [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
    expect(paras.find((t) => t.length > 20), "a paragraph inside <main>").toBeTruthy();
    expect(html).toContain('<link rel="canonical"');
  });
}

for (const k of kinds) {
  test(`no JS, ${k.label}: title, H1, first paragraph and byline are in the server HTML`, async ({ request }) => {
    const item = published.find(k.pick);
    test.skip(!item, `no published ${k.label}`);
    const res = await request.get(itemPath(item!));
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(titleOf(html)).toContain(item!.title.slice(0, 30));
    expect(h1s(html)).toEqual([item!.title.replace(/\s+/g, " ").trim()]);
    const para = firstParagraph(item!.body);
    if (para) expect(text(html)).toContain(para);
    // byline: the publication date as a <time>, and the author in the JSON-LD graph
    // r8 D-series: a project is a story page without a dated byline (the type and category line stands in), so only
    // its JSON-LD carries the date; every other kind still shows the date as a <time>.
    if (k.label !== "project") expect(html).toMatch(new RegExp(`<time[^>]*dateTime="${item!.publishedAt}"`, "i"));
    else expect(html).toMatch(/class="meta"><span class="type">/);
    const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
    expect(ld).toContain('"author"');
    expect(ld).toContain(item!.publishedAt);
  });
}
