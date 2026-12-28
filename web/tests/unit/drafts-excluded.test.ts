import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as content from "@/lib/content";
import { publicRoutes } from "@/lib/routes";
import { FEEDS, renderFeed } from "@/lib/rss";
import { MODES } from "@/lib/schema";
import sitemap from "../../src/app/sitemap";

// A fixture CONTENT_DIR with one published and one draft item of every type in every mode. Each draft carries a
// tag, category and series of its own, so a label that only a draft uses must not get a page either.
let tmp: string;
const prev = process.env.CONTENT_DIR;
const DRAFT = /draft-/;

function write(mode: string, slug: string, fm: Record<string, unknown>) {
  const f = path.join(tmp, "items", mode, `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
  fs.writeFileSync(f, `---\n${yaml}\n---\nגוף`);
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "drafts-"));
  process.env.CONTENT_DIR = tmp;
  for (const mode of MODES) {
    for (const type of ["post", "article", "project"]) {
      const base = { mode, type, title: "כותרת", category: "shared-cat", tags: ["shared-tag"], lang: "he", publishedAt: "2026-10-01" };
      write(mode, `pub-${mode}-${type}`, { ...base, status: "published", series: { slug: "shared-series", order: 1 } });
      write(mode, `draft-${mode}-${type}`, {
        ...base,
        status: "draft",
        publishedAt: "2026-10-09", // newer than every published item: a leak would sort first
        category: "draft-cat",
        tags: ["draft-tag"],
        series: { slug: "draft-series", order: 1 },
      });
    }
  }
});
afterAll(() => {
  process.env.CONTENT_DIR = prev;
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("drafts never reach a public surface", () => {
  it("every page list", () => {
    const lists = [
      content.developerProjects(),
      content.developerWriting(),
      content.philosopherArticles(),
      ...MODES.flatMap((m) => [
        content.modeReading(m),
        content.seriesItems(m, "shared-series"),
        content.seriesItems(m, "draft-series"),
        content.categoryItems(m, "shared-cat"),
        content.categoryItems(m, "draft-cat"),
      ]),
      content.tagItems("shared-tag"),
      content.tagItems("draft-tag"),
    ];
    for (const l of lists) for (const i of l) expect(i.slug).not.toMatch(DRAFT);
    expect(lists.flat().length).toBeGreaterThan(0);
    for (const m of MODES) {
      expect(content.newest(m)?.slug).toMatch(/^pub-/);
      expect(content.seriesOf(m)).toEqual(["shared-series"]);
      expect(content.categoriesOf(m)).toEqual(["shared-cat"]);
    }
    expect(content.allTags()).toEqual(["shared-tag"]);
  });

  it("next-to-read", () => {
    const item = content.modeReading("philosopher")[0];
    for (const i of content.nextToRead(item, 10)) expect(i.slug).not.toMatch(DRAFT);
  });

  it("every RSS feed", () => {
    for (const f of FEEDS) {
      const xml = renderFeed(f);
      expect(xml).toContain("pub-");
      expect(xml).not.toMatch(/draft-/);
    }
  });

  it("the route list and the sitemap", () => {
    const routes = publicRoutes();
    expect(routes.some((r) => r.includes("pub-philosopher-article"))).toBe(true);
    expect(routes.filter((r) => DRAFT.test(r))).toEqual([]);
    const urls = sitemap().map((s) => s.url);
    expect(urls.length).toBe(routes.length);
    expect(urls.filter((u) => DRAFT.test(u))).toEqual([]);
  });
});
