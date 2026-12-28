import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContentStoreError, createLocalStore, getContentStore, type ContentStore } from "@/lib/content-store";

let tmp: string;
let store: ContentStore;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cstore-"));
  store = createLocalStore(() => ({ content: path.join(tmp, "content"), media: path.join(tmp, "media"), staging: path.join(tmp, "staging") }));
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe("local ContentStore", () => {
  it("reads a missing file as null and exists() is false", async () => {
    expect(await store.read("web/content/nope.md")).toBeNull();
    expect(await store.read("web/content/nope.md", "utf8")).toBeNull();
    expect(await store.exists("web/content/nope.md")).toBe(false);
  });

  it("writes text, creating folders, and reads it back as text and as a Buffer", async () => {
    await store.commit([{ path: "web/content/items/developer/a.md", content: "héllo\n" }], "m");
    expect(fs.readFileSync(path.join(tmp, "content", "items", "developer", "a.md"), "utf8")).toBe("héllo\n");
    expect(await store.read("web/content/items/developer/a.md", "utf8")).toBe("héllo\n");
    const buf = await store.read("web/content/items/developer/a.md");
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(await store.exists("web/content/items/developer/a.md")).toBe(true);
  });

  it("round-trips binary content byte for byte, under the media root", async () => {
    const bytes = Buffer.from([0, 255, 1, 254, 0x89, 0x50]);
    await store.commit([{ path: "web/public/media/library/x.webp", content: bytes }], "m");
    expect((await store.read("web/public/media/library/x.webp"))!.equals(bytes)).toBe(true);
    expect(fs.readFileSync(path.join(tmp, "media", "library", "x.webp")).equals(bytes)).toBe(true);
  });

  it("maps the staging prefix to its own root", async () => {
    await store.commit([{ path: "web/scripts/images/proposed/s/cover.webp", content: Buffer.from("w") }], "m");
    expect(fs.existsSync(path.join(tmp, "staging", "s", "cover.webp"))).toBe(true);
  });

  it("overwrites atomically and leaves no temp file behind", async () => {
    await store.commit([{ path: "web/content/t.yaml", content: "one" }], "m");
    await store.commit([{ path: "web/content/t.yaml", content: "two" }], "m");
    expect(await store.read("web/content/t.yaml", "utf8")).toBe("two");
    expect(fs.readdirSync(path.join(tmp, "content"))).toEqual(["t.yaml"]);
  });

  it("deletes with null, and deleting a missing file is not an error", async () => {
    await store.commit([{ path: "web/content/d.md", content: "x" }], "m");
    await store.commit([{ path: "web/content/d.md", content: null }, { path: "web/content/never.md", content: null }], "m");
    expect(await store.exists("web/content/d.md")).toBe(false);
  });

  it("applies several changes in order (a move: write the copy, delete the original)", async () => {
    await store.commit([{ path: "web/content/items/a.md", content: "body" }], "m");
    const body = await store.read("web/content/items/a.md");
    await store.commit([{ path: "web/content/trash/a.md", content: body }, { path: "web/content/items/a.md", content: null }], "m");
    expect(await store.read("web/content/trash/a.md", "utf8")).toBe("body");
    expect(await store.exists("web/content/items/a.md")).toBe(false);
  });

  it("lists names in a folder, sorted; a missing folder is []", async () => {
    await store.commit([{ path: "web/content/items/b.md", content: "" }, { path: "web/content/items/a.md", content: "" }, { path: "web/content/items/sub/c.md", content: "" }], "m");
    expect(await store.list("web/content/items")).toEqual(["a.md", "b.md", "sub"]);
    expect(await store.list("web/content/items/")).toEqual(["a.md", "b.md", "sub"]);
    expect(await store.list("web/content/missing")).toEqual([]);
  });

  it.each([
    "/etc/passwd",
    "web/content/../../etc/passwd",
    "web/content/items/../../../x",
    "web/contentx/a.md",
    "web/src/lib/a.ts",
    "package.json",
    "web/content\\a.md",
    "web/content//a.md",
    "web/content/./a.md",
    "web/content/a\0.md",
    "",
  ])("rejects the path %j", async (p) => {
    await expect(store.read(p)).rejects.toBeInstanceOf(ContentStoreError);
    await expect(store.commit([{ path: p, content: "x" }], "m")).rejects.toBeInstanceOf(ContentStoreError);
  });

  it("checks every path before writing any, so a bad batch writes nothing", async () => {
    await expect(store.commit([{ path: "web/content/ok.md", content: "x" }, { path: "web/src/bad.ts", content: "x" }], "m")).rejects.toThrow();
    expect(await store.exists("web/content/ok.md")).toBe(false);
  });

  it("the default store follows CONTENT_DIR at call time", async () => {
    const prev = process.env.CONTENT_DIR;
    process.env.CONTENT_DIR = path.join(tmp, "envcontent");
    try {
      await getContentStore().commit([{ path: "web/content/e.md", content: "env" }], "m");
      expect(fs.readFileSync(path.join(tmp, "envcontent", "e.md"), "utf8")).toBe("env");
    } finally {
      if (prev === undefined) delete process.env.CONTENT_DIR;
      else process.env.CONTENT_DIR = prev;
    }
  });
});
