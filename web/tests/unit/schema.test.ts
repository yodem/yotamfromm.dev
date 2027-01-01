import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ContentItem, slugOf } from "@/lib/schema";
import { getItem, getItems, getPublished } from "@/lib/items";

const valid = {
  mode: "philosopher",
  type: "post",
  title: "שניים טובים מן האחד",
  summary: "פתיחה",
  category: "modern-jewish-thought",
  tags: ["קהלת"],
  lang: "he",
  status: "published",
  publishedAt: "2026-10-01",
};

describe("ContentItem schema", () => {
  it("accepts a minimal published post and fills defaults", () => {
    const r = ContentItem.parse(valid);
    expect(r.comments).toBe(true);
    expect(r.sample).toBe(false);
  });

  it("accepts lang en on a developer item (r12)", () => {
    expect(ContentItem.parse({ ...valid, mode: "developer", lang: "en" }).lang).toBe("en");
  });

  it("accepts series, image and source", () => {
    const r = ContentItem.parse({
      ...valid,
      type: "article",
      series: { slug: "yahadutechnologia", order: 2 },
      image: { src: "/media/x/cover.webp", alt: "עיגולים", prompt: "p", provider: "codex" },
      source: { kind: "drive", ref: "1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8" },
    });
    expect(r.series?.order).toBe(2);
  });

  it.each([
    ["unknown mode", { mode: "phil" }],
    ["unknown type", { type: "essay" }],
    ["en lang outside the developer section", { mode: "together", lang: "en" }],
    ["unknown lang", { lang: "fr" }],
    ["bad date", { publishedAt: "01/10/2026" }],
    ["series order 0", { series: { slug: "s", order: 0 } }],
    ["unknown source kind", { source: { kind: "web", ref: "x" } }],
    ["unknown image provider", { image: { src: "/a.webp", alt: "a", prompt: "p", provider: "dalle" } }],
    ["empty category", { category: "" }],
  ])("rejects %s", (_name, patch) => {
    expect(ContentItem.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it("derives a slug from a file name", () => {
    expect(slugOf("/x/items/philosopher/two-are-better.md")).toBe("two-are-better");
  });
});

describe("items loader", () => {
  let tmp: string;
  const prev = process.env.CONTENT_DIR;
  const write = (rel: string, fm: Record<string, unknown>) => {
    const f = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
    fs.writeFileSync(f, `---\n${yaml}\n---\nגוף`);
  };

  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "items-"));
    process.env.CONTENT_DIR = tmp;
    write("items/philosopher/pub.md", valid);
    write("items/philosopher/old.md", { ...valid, publishedAt: "2025-01-01" });
    write("items/philosopher/wip.md", { ...valid, status: "draft" });
    write("items/developer/dev.md", { ...valid, mode: "developer", publishedAt: "2026-10-05" });
    write("items/together/mid.md", { ...valid, mode: "together", publishedAt: "2026-10-03" });
  });
  afterAll(() => {
    process.env.CONTENT_DIR = prev;
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("getPublished excludes drafts and sorts newest first", () => {
    expect(getPublished().map((i) => i.slug)).toEqual(["dev", "mid", "pub", "old"]);
  });

  it("filters by mode", () => {
    expect(getPublished({ mode: "philosopher" }).map((i) => i.slug)).toEqual(["pub", "old"]);
    expect(getPublished({ mode: "together" }).map((i) => i.slug)).toEqual(["mid"]);
  });

  it("includes drafts only when asked", () => {
    expect(getItems({ includeDrafts: true }).map((i) => i.slug)).toContain("wip");
    expect(getItem("philosopher", "wip")).toBeUndefined();
    expect(getItem("philosopher", "wip", { includeDrafts: true })?.status).toBe("draft");
  });

  it("throws with the file name on invalid frontmatter", () => {
    write("items/developer/bad.md", { ...valid, mode: "developer", type: "essay" });
    expect(() => getItems({ includeDrafts: true })).toThrow(/bad\.md/);
    fs.rmSync(path.join(tmp, "items/developer/bad.md"));
  });
});

describe("date fields", () => {
  const base = { mode: "together", type: "post", title: "t", category: "c", lang: "he", status: "draft", publishedAt: "2026-01-31" };
  it.each(["publishedAt", "createdAt", "updatedAt"])("%s must be a real calendar day", (field) => {
    for (const day of ["2026-13-01", "2026-02-30", "2025-02-29", "2026-00-10"]) expect(ContentItem.safeParse({ ...base, [field]: day }).success, day).toBe(false);
    expect(ContentItem.safeParse({ ...base, [field]: "2028-02-29" }).success).toBe(true);
  });
});
