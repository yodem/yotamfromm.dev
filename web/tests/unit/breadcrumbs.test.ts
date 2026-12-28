import { describe, expect, it } from "vitest";
import { crumbLabels } from "@/lib/breadcrumb-labels";
import { parentOf, trailFor } from "@/lib/breadcrumbs";
import { getPublished } from "@/lib/items";
import { itemPath, modeTagPath, modesOfTag, publicRoutes, tagPath } from "@/lib/routes";

const labels = crumbLabels();
const names = (p: string, titles: Record<string, string> = {}) => trailFor(p, { labels, titles })?.map((c) => c.name);

describe("breadcrumb trails", () => {
  it("has none on the home, a mode's home, or a path that is not a page", () => {
    for (const p of ["/", "/developer/", "/together/", "/philosopher/", "/developer/blog/nope/", "/nowhere/", "/developer/tags/"]) {
      expect(trailFor(p, { labels, titles: {} }), p).toBeNull();
    }
  });
  it("runs mode > section > page for an item, the page last and not a link", () => {
    const t = trailFor("/developer/blog/x/", { labels, titles: { "/developer/blog/x/": "כותרת" } })!;
    expect(t.map((c) => c.name)).toEqual(["Developer", "בלוג", "כותרת"]);
    expect(t.map((c) => c.href)).toEqual(["/developer/", "/developer/blog/", undefined]);
    expect(parentOf(t)?.href).toBe("/developer/blog/");
  });
  it("puts each kind of item under its own section", () => {
    expect(names("/developer/projects/p/", { "/developer/projects/p/": "P" })).toEqual(["Developer", "פרויקטים", "P"]);
    expect(names("/together/posts/p/", { "/together/posts/p/": "P" })).toEqual(["יחד", "בלוג", "P"]);
    expect(names("/philosopher/articles/a/", { "/philosopher/articles/a/": "A" })).toEqual(["פילוסוף", "מאמרים", "A"]);
    expect(names("/philosopher/posts/a/", { "/philosopher/posts/a/": "A" })).toEqual(["פילוסוף", "בלוג", "A"]);
    expect(names("/developer/series/s/", { "/developer/series/s/": "סדרה: S" })).toEqual(["Developer", "בלוג", "סדרה: S"]);
    expect(names("/philosopher/category/c/", { "/philosopher/category/c/": "קטגוריה: C" })).toEqual(["פילוסוף", "בלוג", "קטגוריה: C"]);
  });
  it("an index page ends the trail; /philosopher/posts/ has no page, so no trail", () => {
    expect(names("/developer/cv/")).toEqual(["Developer", "קורות חיים"]);
    expect(names("/together/series/")).toEqual(["יחד", "סדרות"]);
    expect(names("/philosopher/posts/")).toBeUndefined();
  });
  it("shared pages hang under the home; the cross-mode tag page takes the tag from the path", () => {
    expect(names("/about/")).toEqual(["בית", "אודות"]);
    expect(names("/contact/")).toEqual(["בית", "יצירת קשר"]);
    expect(names(`/tags/${encodeURIComponent("כישלון")}/`)).toEqual(["בית", "תגית: כישלון"]);
    expect(parentOf(trailFor("/about/", { labels, titles: {} })!)?.href).toBe("/");
  });
  it("a tag inside a mode is mode > tag, and only when that page exists", () => {
    const p = modeTagPath("together", "למידה");
    expect(names(p, { [decodeURIComponent(p)]: "תגית: למידה" })).toEqual(["יחד", "תגית: למידה"]);
    expect(names(p)).toBeUndefined();
  });
});

describe("tag scopes (real content)", () => {
  const published = getPublished();
  const routes = new Set(publicRoutes());
  it("every item's chips lead to a tag page of its own mode, and that page is a public route", () => {
    for (const i of published) for (const t of i.tags) expect(routes.has(modeTagPath(i.mode, t)), `${itemPath(i)} ${t}`).toBe(true);
  });
  it("the cross-mode page is a public route only for a tag in two or more modes", () => {
    for (const t of new Set(published.flatMap((i) => i.tags))) expect(routes.has(tagPath(t)), t).toBe(modesOfTag(published, t).length > 1);
  });
});
