// Review fix round 1 (ys-site-data): the per-mode tag registry (content/tags.json) is enforced on CMS writes, not only on
// reads. An unknown or wrong-mode tag is refused with a field error before anything is written, and the editor suggests
// only the mode's own registered tags.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let dir: string;
const itemFile = (mode: string, slug: string) => path.join(dir, "content", "items", mode, `${slug}.md`);

beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-tags-"));
  fs.mkdirSync(path.join(dir, "content", "items", "philosopher"), { recursive: true });
  fs.writeFileSync(path.join(dir, "content", "tags.json"), JSON.stringify({ developer: ["dev-only"], together: [], philosopher: ["phil-one", "phil-two"] }));
  vi.stubEnv("CONTENT_DIR", path.join(dir, "content"));
  vi.stubEnv("COVER_STAGING_DIR", path.join(dir, "staging"));
  vi.stubEnv("COVER_PUBLIC_DIR", path.join(dir, "public-media"));
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

const form = (tags: string, slug = "tagged") => ({
  intent: "create" as const, mode: "philosopher" as const, slug, type: "post" as const, title: "כותרת", summary: "", category: "פילוסופיה",
  seriesSlug: "", seriesOrder: "", tags, status: "draft" as const, publishedAt: "2026-09-01", comments: true, abstract: "", body: "גוף",
});

describe("saveItem enforces the tag registry", () => {
  it("saves registered tags", async () => {
    const { saveItem } = await import("@/lib/editor");
    expect(await saveItem(form("phil-one, phil-two"))).toEqual({ ok: true });
    expect(fs.existsSync(itemFile("philosopher", "tagged"))).toBe(true);
  });
  it("refuses an unknown tag and a tag registered for another mode, and writes nothing", async () => {
    const { saveItem } = await import("@/lib/editor");
    expect(await saveItem(form("phil-one, not-registered"))).toEqual({ ok: false, error: "invalid", tags: ["not-registered"] });
    expect(await saveItem(form("dev-only", "other"))).toEqual({ ok: false, error: "invalid", tags: ["dev-only"] });
    expect(fs.existsSync(itemFile("philosopher", "tagged"))).toBe(false);
    expect(fs.existsSync(itemFile("philosopher", "other"))).toBe(false);
  });
  it("a refused save never leaves a file that would break the next read", async () => {
    const { saveItem } = await import("@/lib/editor");
    await saveItem(form("bad-tag"));
    const { getItems } = await import("@/lib/items");
    expect(() => getItems({ includeDrafts: true })).not.toThrow();
  });
  it("without a registry a save throws and writes nothing (the registry is required)", async () => {
    fs.rmSync(path.join(dir, "content", "tags.json"));
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "");
    const { saveItem } = await import("@/lib/editor");
    await expect(saveItem(form("anything"))).rejects.toThrow(/tags\.json is missing/);
    expect(fs.existsSync(itemFile("philosopher", "tagged"))).toBe(false);
  });
  it("the explicit fixture option lets a save through without a registry", async () => {
    fs.rmSync(path.join(dir, "content", "tags.json"));
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "1");
    const { saveItem } = await import("@/lib/editor");
    expect(await saveItem(form("anything"))).toEqual({ ok: true });
  });
});

describe("saveEntry returns a field error for the tags", () => {
  it("an unknown tag is a tags field error and nothing is written", async () => {
    const { saveEntry } = await import("@/lib/cms/editor/save");
    const { newDraft } = await import("@/lib/cms/editor/templates");
    const { resolveCollection } = await import("@/lib/cms/editor/registry");
    const resolved = resolveCollection("philosopher-posts");
    if (resolved.kind !== "items") throw new Error("collection");
    const draft = { ...newDraft("philosopher", "post", "2026-10-25"), slug: "tag-entry", title: "כותרת", category: "פילוסופיה", tags: ["phil-one", "nope"] };
    const result = await saveEntry(draft, "create", resolved.collection, [], { revalidate: () => {}, patterns: [] });
    expect(result).toMatchObject({ ok: false, error: "invalid" });
    expect(result.ok === false && "fields" in result ? Object.keys(result.fields) : []).toEqual(["tags"]);
    expect(fs.existsSync(itemFile("philosopher", "tag-entry"))).toBe(false);
    const ok = await saveEntry({ ...draft, tags: ["phil-two"] }, "create", resolved.collection, [], { revalidate: () => {}, patterns: [] });
    expect(ok).toMatchObject({ ok: true });
  });
});

describe("editor options come from the mode's registry", () => {
  it("registeredTags reads the mode's list", async () => {
    const { registeredTags } = await import("@/lib/items");
    expect(registeredTags("philosopher")).toEqual(["phil-one", "phil-two"]);
    expect(registeredTags("together")).toEqual([]);
  });
});
