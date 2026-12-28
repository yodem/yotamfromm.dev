// r10 F304: the developer series come from the posts' front matter; a draft never appears, not even in the local
// draft preview; a series with only drafts has no page; the order is series.order.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

let dir = "";
const post = (n: string, status: string, order: number, series = "ser-a") =>
  `---\nmode: developer\ntype: post\ntitle: "${n}"\nsummary: "s"\ncategory: ai-workflow\nseries: { slug: ${series}, order: ${order} }\ntags: [t]\nlang: he\nstatus: ${status}\npublishedAt: "2026-01-0${order}"\ncomments: false\nsample: false\n---\nbody\n`;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "dev-series-"));
  const items = path.join(dir, "items", "developer");
  fs.mkdirSync(items, { recursive: true });
  fs.writeFileSync(path.join(items, "c.md"), post("c", "published", 3));
  fs.writeFileSync(path.join(items, "a.md"), post("a", "published", 1));
  fs.writeFileSync(path.join(items, "b.md"), post("b", "draft", 2));
  fs.writeFileSync(path.join(items, "only-draft.md"), post("d", "draft", 1, "ser-b"));
  vi.stubEnv("CONTENT_DIR", dir);
  vi.stubEnv("PREVIEW_DRAFTS", "1");
});
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("developer series", () => {
  it("lists published posts in series.order and drops drafts, even in the draft preview", async () => {
    const { developerSeriesParts } = await import("../../src/lib/agents/dev-series");
    expect(developerSeriesParts("ser-a").map((p) => p.slug)).toEqual(["a", "c"]);
  });
  it("has no series (so no page) for a slug whose posts are all drafts, and none for an unknown slug", async () => {
    const { developerSeries, developerSeriesParts } = await import("../../src/lib/agents/dev-series");
    expect(developerSeries().map((s) => s.slug)).toEqual(["ser-a"]);
    expect(developerSeriesParts("ser-b")).toEqual([]);
    expect(developerSeriesParts("nope")).toEqual([]);
  });
});
