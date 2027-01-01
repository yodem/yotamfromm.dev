// The search pages on the server side: what is in the HTML before any script, what keeps them out of indexes and
// analytics, and the pieces of the ways in. The browser paths are in tests/e2e/openers.spec.ts and shell.spec.ts.
import fs from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/search/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname}));

import sitemap from "@/app/sitemap";
import PartCounts from "@/components/search/PartCounts";
import SearchEntry, { DrawerSearch } from "@/components/search/SearchEntry";
import SearchHit, { flowOf } from "@/components/search/SearchHit";
import SearchRoute from "@/components/search/SearchRoute";
import { clickEvent, type ElLike } from "@/lib/analytics/click-map";
import { crumbLabels } from "@/lib/breadcrumb-labels";
import { trailFor } from "@/lib/breadcrumbs";
import { pageMetadata } from "@/lib/metadata";
import { publicRoutes } from "@/lib/routes";
import type { Hit } from "@/lib/search/engine";
import { isSearchPath, searchHref } from "@/lib/search/paths";

const page = (locale: "he" | "en") => renderToStaticMarkup(h(SearchRoute, { locale }));
const sides = (html: string) => [...html.matchAll(/<section class="side" data-mode="(\w+)"/g)].map((m) => m[1]);

describe("the search page before any script", () => {
  for (const [locale, title, order] of [
    ["he", "חיפוש", ["philosopher", "together", "developer"]],
    ["en", "Search", ["developer", "together", "philosopher"]],
  ] as const) {
    const html = page(locale);
    it(`${locale}: one h1, three panels in reading order, still bars`, () => {
      expect(html.match(/<h1 /g)).toHaveLength(1);
      expect(html).toContain(`<h1 class="page-title">${title}</h1>`);
      expect(sides(html)).toEqual(order);
      expect(html.match(/class="bars"/g)).toHaveLength(3);
      expect(html.match(/role="status"/g)).toHaveLength(1);
    });
    it(`${locale}: a submit without script sends nothing`, () => {
      const form = /<form[^>]*role="search"[^>]*>.*?<\/form>/.exec(html)![0];
      expect(form).toContain('method="dialog"');
      expect(form).not.toContain("action=");
      expect(form.match(/<input [^>]*>/)![0]).not.toMatch(/\sname=/);
    });
    it(`${locale}: no click on the page is measured, and without script there are ways on`, () => {
      expect(html).toContain('<div class="search-page" data-ga-no-click="">');
      const none = /<noscript>([\s\S]*)<\/noscript>/.exec(html)![1];
      expect(none).toContain('href="/developer/blog/"');
      expect(none).toContain('href="/together/posts/"');
      expect(none).toContain('href="/philosopher/articles/"');
      expect(none).toMatch(/href="\/(developer|together|philosopher)\/tags\//);
    });
  }
  it("the other language's part names are marked", () => {
    expect(page("en")).toContain('<h2 id="side-together-t" lang="he" dir="rtl">יחד</h2>');
    expect(page("he")).toContain('<h2 id="side-developer-t" lang="en" dir="ltr">Developer</h2>');
  });
  it("no search component writes markup from a string", () => {
    const dir = path.join(process.cwd(), "src", "components", "search");
    for (const f of fs.readdirSync(dir)) expect(fs.readFileSync(path.join(dir, f), "utf8"), f).not.toContain("dangerouslySetInnerHTML");
  });
  it("a click inside the opted-out page is no event, even on a button that says the words", () => {
    const button: ElLike = {
      tagName: "BUTTON",
      textContent: "מילים של קורא",
      getAttribute: () => null,
      closest: (sel) => (sel.startsWith("a[href]") ? button : sel.includes("[data-ga-no-click]") ? button : null),
    };
    expect(clickEvent(button, "https://yotamfromm.dev/search/")).toBeNull();
  });
});

describe("one result", () => {
  const hit = (over: Partial<Hit["piece"]> = {}): Hit => ({
    piece: { mode: "together", slug: "a", url: "/together/posts/a/", title: "<img src=x> תשובה", summary: "", tags: [], type: "post", lang: "he", created: "2026-03-14", ...over },
    score: 1,
    places: 2,
    titleRanges: [[12, 17]],
    passage: { text: "Rosenzweig said <b>teshuva</b> תשובה", from: "text", ranges: [], cutStart: true, cutEnd: false },
  });
  const html = (over?: Partial<Hit["piece"]>) => renderToStaticMarkup(h(SearchHit, { hit: hit(over), locale: "en", type: "Post", places: "2 times in the text" }));

  it("shows text from the file as text, marks the match and links without the words", () => {
    expect(html()).toMatch(/<a href="\/together\/posts\/a\/?">&lt;img src=x&gt; <mark>תשובה<\/mark><\/a>/);
    expect(html()).toContain("…Rosenzweig said &lt;b&gt;teshuva&lt;/b&gt;");
    expect(html()).toMatch(/<li class="hit" lang="he" dir="rtl">/);
    expect(html()).toContain('<p class="hit-meta" lang="en" dir="ltr">');
  });
  it("shows the creation day, and month and year for an estimate", () => {
    expect(html()).toContain('<time dateTime="2026-03-14">March 14, 2026</time>');
    expect(html({ approx: true })).toContain('<time dateTime="2026-03">March 2026</time>');
  });
  it("shows the tag or series that matched, with the same mark", () => {
    const found: Hit = { ...hit(), labels: [{ text: "Weekly portion", ranges: [[7, 14]] }] };
    const out = renderToStaticMarkup(h(SearchHit, { hit: found, locale: "en", type: "Post" }));
    expect(out).toContain('<bdi class="hit-label">Weekly <mark>portion</mark></bdi>');
  });
  it("a part with no result is no link in the phone row: its panel is hidden there", () => {
    const out = renderToStaticMarkup(
      h(PartCounts, { label: "Parts", parts: [{ mode: "developer", name: "Developer", count: 2 }, { mode: "together", name: "Together", count: 0 }] }),
    );
    expect(out.match(/<a /g)).toHaveLength(1);
    expect(out).toContain('href="#side-developer"');
    expect(out).not.toContain('href="#side-together"');
    expect(out).toContain('<span data-empty="">');
  });
  it("a passage runs in the direction of most of its letters", () => {
    expect(flowOf("Rosenzweig writes about תשובה").dir).toBe("ltr");
    expect(flowOf("AI בתוך משפט עברי ארוך").dir).toBe("rtl");
  });
});

describe("kept out of indexes and feeds", () => {
  for (const url of ["/search/", "/developer/search/"]) {
    it(`${url}: noindex, no twin, not in the sitemap`, () => {
      const meta = pageMetadata(url, "Search", "x", { unlisted: true });
      expect(meta.robots).toEqual({ index: false, follow: true });
      expect(Object.keys(meta.alternates!.types!)).toEqual(["application/rss+xml"]);
      expect(publicRoutes()).not.toContain(url);
      expect(sitemap().filter((e) => e.url.endsWith(url))).toEqual([]);
      expect(isSearchPath(url)).toBe(true);
    });
  }
  it("other pages keep their twins and stay indexable", () => {
    const meta = pageMetadata("/about/", "About", "x");
    expect(meta.robots).toBeUndefined();
    expect(Object.keys(meta.alternates!.types!)).toContain("text/markdown");
    expect(isSearchPath("/developer/blog/search/")).toBe(false);
  });
  it("has a breadcrumb in each language", () => {
    expect(trailFor("/search/", { labels: crumbLabels("he"), titles: {} })?.map((c) => c.name)).toEqual(["בית", "חיפוש"]);
    expect(trailFor("/developer/search/", { labels: crumbLabels("en"), titles: {} })?.map((c) => c.name)).toEqual(["Developer", "Search"]);
  });
});

describe("the ways in", () => {
  it("developer pages lead to the English page, all others to the Hebrew one", () => {
    expect(searchHref("developer")).toBe("/developer/search/");
    for (const m of ["home", "together", "philosopher"]) expect(searchHref(m)).toBe("/search/");
  });
  it("the header link is named, and current on a search page only", () => {
    const entry = (at: string) => {
      nav.pathname = at;
      return renderToStaticMarkup(h(SearchEntry, { href: "/search/", label: "חיפוש" }));
    };
    expect(entry("/search/")).toContain('aria-current="page"');
    expect(entry("/about/")).not.toContain("aria-current");
    expect(entry("/about/")).toContain('aria-label="חיפוש"');
    expect(entry("/about/")).toMatch(/href="\/search\/?"/);
  });
  it("the menu's field sends nothing by itself either", () => {
    const html = renderToStaticMarkup(h(DrawerSearch, { href: "/search/", label: "חיפוש באתר", hint: "חיפוש" }));
    expect(html).toContain('method="dialog"');
    expect(html).not.toMatch(/\sname=/);
    expect(html).not.toContain("data-search-page-field");
  });
});
