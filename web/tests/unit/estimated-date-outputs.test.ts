// A publication day that is the item's estimated creation day never goes out as an exact date: no RSS pubDate, no
// sitemap lastModified, YYYY-MM in JSON-LD, the page metadata and the twins. An exact item keeps the full day.
import { XMLParser } from "fast-xml-parser";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import * as devBlog from "@/app/(developer)/developer/blog/[slug]/page";
import * as devProjects from "@/app/(developer)/developer/projects/[slug]/page";
import * as phArticles from "@/app/(philosopher)/philosopher/articles/[slug]/page";
import * as phPosts from "@/app/(philosopher)/philosopher/posts/[slug]/page";
import * as togetherPage from "@/app/(together)/together/posts/[slug]/page";
import sitemap from "@/app/sitemap";
import ItemJsonLd from "@/components/seo/ItemJsonLd";
import { resolvePage } from "@/lib/agents/markdown";
import { getPublished } from "@/lib/items";
import { renderFeed } from "@/lib/rss";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";

const fake = vi.hoisted(() => {
  const base = { title: "T", summary: "S", category: "c", tags: [], status: "published", publishedAt: "2025-02-15", createdAt: "2025-02-15", body: "B" };
  return [
    { ...base, slug: "estimated", createdApprox: true },
    { ...base, slug: "exact" },
  ];
});
function of(mode: string, type: string) {
  return () => fake.map((i) => ({ ...i, mode, type, lang: "he" }));
}
vi.mock("@/lib/content", async (original) => ({
  ...(await original<object>()),
  togetherPosts: of("together", "post"),
  philosopherPosts: of("philosopher", "post"),
  philosopherArticles: of("philosopher", "article"),
}));
vi.mock("@/components/developer/data", async (original) => ({ ...(await original<object>()), posts: of("developer", "post"), projects: of("developer", "project") }));

const published = getPublished({ mode: "together" });
const estimated = published.find((i) => i.createdApprox && i.publishedAt === i.createdAt && !i.updatedAt) as Item;
const exact = published.find((i) => !i.createdApprox && !i.updatedAt) as Item;

describe("an estimated publication day", () => {
  it("the content has an estimated and an exact item to check", () => {
    expect(estimated).toBeDefined();
    expect(exact).toBeDefined();
  });

  it("RSS: no pubDate, and the feed keeps publication order", () => {
    const entries = [new XMLParser().parse(renderFeed("together")).rss.channel.item].flat() as { link: string; pubDate?: string }[];
    const entry = (i: Item) => entries.find((e) => e.link.endsWith(itemPath(i)))!;
    expect(entry(estimated).pubDate).toBeUndefined();
    expect(entry(exact).pubDate).toBe(new Date(`${exact.publishedAt}T12:00:00Z`).toUTCString());
    const days = entries.map((e) => getPublished().find((i) => e.link.endsWith(itemPath(i)))!.publishedAt);
    expect(days).toEqual([...days].sort().reverse());
  });

  it("sitemap: no lastModified", () => {
    const entries = sitemap();
    const entry = (i: Item) => entries.find((e) => new URL(e.url).pathname === itemPath(i))!;
    expect(entry(estimated).lastModified).toBeUndefined();
    expect(entry(exact).lastModified).toBe(exact.publishedAt);
  });

  it("JSON-LD: month only", () => {
    const ld = (i: Item) => renderToStaticMarkup(createElement(ItemJsonLd, { item: i }));
    const month = estimated.publishedAt.slice(0, 7);
    expect(ld(estimated)).toContain(`"datePublished":"${month}"`);
    expect(ld(estimated)).toContain(`"dateModified":"${month}"`);
    expect(ld(estimated)).not.toContain(estimated.publishedAt);
    expect(ld(exact)).toContain(`"datePublished":"${exact.publishedAt}"`);
  });

  it.each([
    ["together posts", togetherPage],
    ["developer blog", devBlog],
    ["developer projects", devProjects],
    ["philosopher posts", phPosts],
    ["philosopher articles", phArticles],
  ])("page metadata (%s): publishedTime is month only", async (_name, page) => {
    const time = async (slug: string) => ((await page.generateMetadata({ params: Promise.resolve({ slug }) })) as { openGraph: { publishedTime: string } }).openGraph.publishedTime;
    expect(await time("estimated")).toBe("2025-02");
    expect(await time("exact")).toBe("2025-02-15");
  });

  it("the text twin's last-updated line: absent", () => {
    expect(resolvePage(itemPath(estimated))!.updated).toBeUndefined();
    expect(resolvePage(itemPath(exact))!.updated).toBe(exact.publishedAt);
  });
});
