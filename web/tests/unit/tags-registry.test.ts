// G4: every tag in front matter is in the per-mode registry (content/tags.json); an unknown tag fails the load.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const WEB = path.resolve(__dirname, "../..");
const real = JSON.parse(fs.readFileSync(path.join(WEB, "content/tags.json"), "utf8")) as Record<string, string[]>;

function fixture(tag: string, registry: Record<string, string[]> | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tags-registry-"));
  fs.mkdirSync(path.join(dir, "items/developer"), { recursive: true });
  const src = fs.readFileSync(path.join(WEB, "content/items/developer/academic-writer.md"), "utf8");
  fs.writeFileSync(path.join(dir, "items/developer/academic-writer.md"), src.replace(/^tags:.*$/m, `tags: ["${tag}"]`));
  if (registry) fs.writeFileSync(path.join(dir, "tags.json"), JSON.stringify(registry));
  return dir;
}

async function load(dir: string) {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", dir);
  const { getItems } = await import("@/lib/items");
  return getItems({ includeDrafts: true });
}

afterEach(() => vi.unstubAllEnvs());

describe("tag registry", () => {
  it("lists tags for all three modes, sorted and unique", () => {
    for (const mode of ["developer", "together", "philosopher"]) {
      expect(Array.isArray(real[mode]), mode).toBe(true);
      expect(new Set(real[mode]).size, mode).toBe(real[mode].length);
    }
  });
  it("loads the real content with the real registry", async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    const { getItems } = await import("@/lib/items");
    expect(getItems({ includeDrafts: true }).length).toBeGreaterThan(0);
  });
  it("an item with a registered tag loads", async () => {
    const items = await load(fixture("known-tag", { developer: ["known-tag"], together: [], philosopher: [] }));
    expect(items).toHaveLength(1);
  });
  it("an item with an unregistered tag fails the load", async () => {
    await expect(load(fixture("not-registered", { developer: ["known-tag"], together: [], philosopher: [] }))).rejects.toThrow(/not-registered.*tags\.json/);
  });
  it("a tag registered for another mode does not count", async () => {
    await expect(load(fixture("only-together", { developer: [], together: ["only-together"], philosopher: [] }))).rejects.toThrow(/only-together/);
  });
  it("a content folder without a registry file is not checked (bare fixtures); the shipped content has one", async () => {
    expect(await load(fixture("x", null))).toHaveLength(1);
    expect(fs.existsSync(path.join(WEB, "content/tags.json"))).toBe(true);
  });

  it("a missing registry throws on load; ALLOW_MISSING_TAG_REGISTRY=1 is the explicit test option", async () => {
    const dir = fixture("anything", null);
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "");
    await expect(load(dir)).rejects.toThrow(/tags\.json is missing/);
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "1");
    expect((await load(dir)).length).toBe(1);
  });
  it("an unreadable registry throws even with the option", async () => {
    const dir = fixture("x", null);
    fs.writeFileSync(path.join(dir, "tags.json"), "{not json");
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "1");
    await expect(load(dir)).rejects.toThrow(/unreadable/);
  });
});
