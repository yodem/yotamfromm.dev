// Structural guards for three editor bugs that need a browser to reproduce (the Verify stage's Playwright run covers
// the behaviour): the upload form must not submit the entry form, and a failed extras write must keep the draft.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { foreignManagedCover } from "../../src/lib/cms/editor/fields";

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, "../..", p), "utf8");

describe("cms editor guards", () => {
  it("the cover dialog is portalled out of the entry form and the upload submit stops propagating", () => {
    expect(read("src/components/admin/cms/editor/CoverField.tsx")).toMatch(/createPortal\(/);
    expect(read("src/components/admin/cms/media/MediaBrowser.tsx")).toMatch(/async function upload[\s\S]{0,200}e\.stopPropagation\(\)/);
  });
  it("a failed extras write keeps the baseline and the autosave", () => {
    expect(read("src/components/admin/cms/editor/EntryEditor.tsx")).toMatch(/if \(data\.extras !== "failed"\) \{\s*setBaseline\([^)]*\)\);\s*storeDel\(storeKey\);/);
  });
  it("only an item's own managed cover is selectable", () => {
    expect(foreignManagedCover("/media/a/cover.webp", "a")).toBe(false);
    expect(foreignManagedCover("/media/b/cover.webp", "a")).toBe(true);
    expect(foreignManagedCover("/media/library/x-1.webp", "a")).toBe(false);
    expect(foreignManagedCover("/media/hero/developer.webp", "a")).toBe(false);
  });
});
