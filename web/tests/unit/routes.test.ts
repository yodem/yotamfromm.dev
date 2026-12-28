import { describe, expect, it } from "vitest";
import { getItems, getPublished } from "@/lib/items";
import { itemPath, modeTagPath, modesOfTag, publicRoutes, STATIC_ROUTES, tagPath } from "@/lib/routes";

describe("publicRoutes (real content)", () => {
  const routes = publicRoutes();
  it("has every static page, no locale prefix, trailing slashes", () => {
    for (const r of STATIC_ROUTES) expect(routes).toContain(r);
    expect(routes.every((r) => r.startsWith("/") && r.endsWith("/"))).toBe(true);
    expect(routes.some((r) => /^\/(en|he)(\/|$)/.test(r))).toBe(false);
  });
  // Round 2: only the developer projects are published; every other item is a draft and stays out.
  it("derives item, series, category and tag routes from published content only", () => {
    const published = getPublished();
    expect(published.length).toBeGreaterThan(0);
    for (const i of published) expect(routes).toContain(itemPath(i));
    // A tag has a page in each mode that carries it; the cross-mode page exists in the sitemap only for a tag in 2+ modes.
    for (const i of published) for (const t of i.tags) expect(routes).toContain(modeTagPath(i.mode, t));
    for (const t of new Set(published.flatMap((i) => i.tags))) {
      if (modesOfTag(published, t).length > 1) expect(routes).toContain(tagPath(t));
      else expect(routes, t).not.toContain(tagPath(t));
    }
    expect(routes).toContain("/developer/projects/academic-writer/");
    expect(routes).toContain("/developer/projects/maagarim-reader/"); // published in round 6 (G12)
    for (const i of getItems({ includeDrafts: true }).filter((x) => x.status !== "published")) {
      expect(routes, i.slug).not.toContain(itemPath(i));
    }
  });
  it("has no duplicates and nothing private", () => {
    expect(new Set(routes).size).toBe(routes.length);
    expect(routes.some((r) => /^\/(admin|api|rss)(\/|$)/.test(r))).toBe(false);
  });
  it("no work-with-me, offer, study or now pages", () => {
    expect(routes.some((r) => /work-with-me|offer|study|\/now\//.test(r))).toBe(false);
  });
});

describe("itemPath", () => {
  it("routes by mode and type", () => {
    expect(itemPath({ mode: "developer", type: "project", slug: "a" })).toBe("/developer/projects/a/");
    expect(itemPath({ mode: "developer", type: "post", slug: "a" })).toBe("/developer/blog/a/");
    expect(itemPath({ mode: "together", type: "article", slug: "a" })).toBe("/together/posts/a/");
    expect(itemPath({ mode: "philosopher", type: "article", slug: "a" })).toBe("/philosopher/articles/a/");
    expect(itemPath({ mode: "philosopher", type: "study", slug: "a" })).toBe("/philosopher/posts/a/");
  });
  it("percent-encodes Hebrew tags", () => {
    expect(tagPath("קהלת")).toBe(`/tags/${encodeURIComponent("קהלת")}/`);
    expect(modeTagPath("developer", "קהלת")).toBe(`/developer/tags/${encodeURIComponent("קהלת")}/`);
  });
});

describe("how-i-work static page", () => {
  it("is a public route with a resolvable Markdown twin and is listed in llms.txt", async () => {
    expect(STATIC_ROUTES as readonly string[]).toContain("/developer/how-i-work/");
    const { resolvePage, llmsTxt } = await import("@/lib/agents/markdown");
    const doc = resolvePage("/developer/how-i-work/");
    expect(doc?.markdown).toMatch(/^# /);
    expect(llmsTxt()).toContain("/developer/how-i-work.md");
  });
});
