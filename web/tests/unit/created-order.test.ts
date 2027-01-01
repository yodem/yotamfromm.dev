// Lists follow the day a piece was created, never an edit or a publish; the feed alone follows publication.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { newestFirst } from "@/components/ui/ItemGridSections";
import { developerSeries } from "@/lib/agents/dev-series";
import { byCreated, createdOf } from "@/lib/created";
import { getPublished } from "@/lib/items";
import { renderWelcomeMail } from "@/lib/newsletter/welcome-mail";
import { renderFeed } from "@/lib/rss";
import { ContentItem } from "@/lib/schema";

let dir = "";
const write = (slug: string, extra: Record<string, unknown>) => {
  const fm = { mode: "developer", type: "post", title: `title-${slug}`, summary: "s", category: "c", tags: [], lang: "en", status: "published", ...extra };
  const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
  fs.writeFileSync(path.join(dir, "items/developer", `${slug}.md`), `---\n${yaml}\n---\nbody`);
};

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "created-order-"));
  fs.mkdirSync(path.join(dir, "items/developer"), { recursive: true });
  // "old" was created first but published (and edited) last
  write("old", { createdAt: "2025-01-01", publishedAt: "2026-12-01", updatedAt: "2026-12-02", series: { slug: "ser-old", order: 1 } });
  write("mid", { publishedAt: "2026-03-01", series: { slug: "ser-mid", order: 1 } });
  write("new", { createdAt: "2026-06-01", createdApprox: true, publishedAt: "2026-02-01" });
  vi.stubEnv("CONTENT_DIR", dir);
});
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

const slugs = (xs: { slug: string }[]) => xs.map((x) => x.slug);

describe("creation order", () => {
  it("the schema keeps both fields and rejects a bad date", () => {
    const item = getPublished().find((i) => i.slug === "new")!;
    expect(item.createdAt).toBe("2026-06-01");
    expect(item.createdApprox).toBe(true);
    expect(ContentItem.safeParse({ ...item, createdAt: "June 2026" }).success).toBe(false);
  });

  it("createdOf falls back to publishedAt", () => {
    expect(createdOf({ publishedAt: "2026-01-01" })).toBe("2026-01-01");
    expect(createdOf({ publishedAt: "2026-01-01", createdAt: "2025-01-01" })).toBe("2025-01-01");
  });

  it("the comparator: creation day, then the later series part, then the slug", () => {
    const p = (slug: string, order?: number) => ({ slug, publishedAt: "2026-01-01", series: order ? { order } : undefined });
    expect(slugs([p("b"), p("one", 1), p("a"), p("two", 2)].sort(byCreated))).toEqual(["two", "one", "a", "b"]);
  });

  it("items and newestFirst follow creation, not publication", () => {
    expect(slugs(getPublished())).toEqual(["new", "mid", "old"]);
    expect(slugs(newestFirst([...getPublished()].reverse()))).toEqual(["new", "mid", "old"]);
  });

  it("the developer series strip follows creation", () => {
    expect(developerSeries().map((s) => s.slug)).toEqual(["ser-mid", "ser-old"]);
  });

  it("the welcome mail takes the newest by creation", () => {
    const { text } = renderWelcomeMail({ baseUrl: "https://example.test", unsubscribeUrl: "https://example.test/u", items: getPublished() });
    expect(text).toContain("title-new");
    expect(text).not.toContain("title-old");
  });

  it("the feed stays in publication order", () => {
    const titles = [...renderFeed("developer").matchAll(/<title>title-(\w+)<\/title>/g)].map((m) => m[1]);
    expect(titles).toEqual(["old", "mid", "new"]);
  });
});
