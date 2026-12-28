// Publishing an item from the editor promotes its staged cover (Phase 4's rule); unpublishing withdraws the public
// copy but never deletes the only copy of a cover.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { syncCover } from "@/lib/editor";

let root = "";
let dirs = { stagingDir: "", publicMediaDir: "" };
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "cover-"));
  dirs = { stagingDir: path.join(root, "proposed"), publicMediaDir: path.join(root, "public", "media") };
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
const stage = (slug: string) => {
  fs.mkdirSync(path.join(dirs.stagingDir, slug), { recursive: true });
  fs.writeFileSync(path.join(dirs.stagingDir, slug, "cover.webp"), "webp");
  fs.writeFileSync(path.join(dirs.stagingDir, slug, "cover.prompt.txt"), "the prompt");
};
const pub = (slug: string) => path.join(dirs.publicMediaDir, slug, "cover.webp");

describe("syncCover", () => {
  it("publish copies the staged WebP (not the prompt) to public/media", async () => {
    stage("a");
    expect(await syncCover({ slug: "a", status: "published" }, dirs)).toBe("promoted");
    expect(fs.readFileSync(pub("a"), "utf8")).toBe("webp");
    expect(fs.existsSync(path.join(dirs.publicMediaDir, "a", "cover.prompt.txt"))).toBe(false);
  });
  it("a draft is never promoted", async () => {
    stage("b");
    expect(await syncCover({ slug: "b", status: "draft" }, dirs)).toBe("none");
    expect(fs.existsSync(pub("b"))).toBe(false);
  });
  it("unpublish always withdraws the public copy", async () => {
    stage("c");
    await syncCover({ slug: "c", status: "published" }, dirs);
    expect(await syncCover({ slug: "c", status: "draft" }, dirs)).toBe("withdrawn");
    expect(fs.existsSync(pub("c"))).toBe(false);
  });
  it("review fix: unpublish with no staged copy moves the only copy back to staging instead of leaving it public", async () => {
    fs.mkdirSync(path.dirname(pub("d")), { recursive: true });
    fs.writeFileSync(pub("d"), "only copy");
    expect(await syncCover({ slug: "d", status: "draft" }, dirs)).toBe("withdrawn");
    expect(fs.existsSync(pub("d"))).toBe(false);
    expect(fs.readFileSync(path.join(dirs.stagingDir, "d", "cover.webp"), "utf8")).toBe("only copy");
  });
  it("refuses unsafe slugs and items without a staged cover", async () => {
    expect(await syncCover({ slug: "../x", status: "published" }, dirs)).toBe("none");
    expect(await syncCover({ slug: "nothing-staged", status: "published" }, dirs)).toBe("none");
  });
});
