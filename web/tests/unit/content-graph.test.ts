// G5: the build-time content graph. Backlinks come from body links, computed once, with no store behind them.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const WEB = path.resolve(__dirname, "../..");

function item(slug: string, body: string, publishedAt = "2026-01-01", tag = "claude-code"): string {
  return [
    "---",
    "mode: developer",
    "type: post",
    `title: Item ${slug}`,
    "summary: A summary.",
    "category: websites",
    `tags: ["${tag}"]`,
    "lang: en",
    "status: published",
    `publishedAt: '${publishedAt}'`,
    "---",
    body,
    "",
  ].join("\n");
}

function fixture(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "content-graph-"));
  fs.mkdirSync(path.join(dir, "items/developer"), { recursive: true });
  for (const [slug, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, "items/developer", `${slug}.md`), text);
  return dir;
}

async function graphOf(dir: string) {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", dir);
  return import("@/lib/graph");
}

afterEach(() => vi.unstubAllEnvs());

describe("content graph", () => {
  const dir = () =>
    fixture({
      a: item("a", "Intro. See [b](/developer/blog/b/) and [b again](/developer/blog/b/#x) and [outside](/nowhere/)."),
      b: item("b", "Body of b. Self [me](/developer/blog/b/).", "2026-02-01"),
      c: item("c", "```\n[b](/developer/blog/b/)\n```\nOnly in code. And [a](/developer/blog/a/) once.", "2026-03-01"),
      d: item("d", "Links [b](/developer/blog/b/) too.", "2026-04-01"),
    });

  it("computes backlinks from body links, once, newest first, with no self link and no code-fence link", async () => {
    const g = await graphOf(dir());
    expect(g.backlinksOf({ mode: "developer", slug: "b" }).map((i) => i.slug)).toEqual(["d", "a"]);
    expect(g.backlinksOf({ mode: "developer", slug: "a" }).map((i) => i.slug)).toEqual(["c"]);
    expect(g.backlinksOf({ mode: "developer", slug: "d" })).toEqual([]);
  });

  it("groups items by tag and keeps pageItems order per mode", async () => {
    const g = await graphOf(dir());
    const graph = g.getGraph();
    expect(graph.tags.get("claude-code")?.length).toBe(4);
    expect(graph.byMode.developer.map((i) => i.slug)).toEqual(["d", "c", "b", "a"]);
    expect(graph.links.get("developer/a")).toEqual(["developer/b"]);
  });

  it("is memoized: the same object comes back for the same content folder", async () => {
    const g = await graphOf(dir());
    expect(g.getGraph()).toBe(g.getGraph());
  });

  it("builds over the shipped content with at least one backlink", async () => {
    vi.resetModules();
    vi.stubEnv("CONTENT_DIR", path.join(WEB, "content"));
    const g = await import("@/lib/graph");
    const graph = g.getGraph();
    expect(graph.items.size).toBeGreaterThan(10);
    expect([...graph.backlinks.values()].some((l) => l.length > 0)).toBe(true);
  });

  it("nextToRead still reads the same pool as before: series, then category, never the item itself", async () => {
    vi.resetModules();
    vi.stubEnv("CONTENT_DIR", dir());
    const { nextToRead } = await import("@/lib/content");
    const { getGraph } = await import("@/lib/graph");
    const a = getGraph().items.get("developer/a")!;
    const next = nextToRead(a, 3);
    expect(next.map((i) => i.slug)).toEqual(["d", "c", "b"]);
  });
});
