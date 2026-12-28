import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { editorHref, isItemPublished, readRunFolder, readStyleSheets, readVoiceProfiles } from "../../src/components/admin/ai/data";

// G24: what the admin "AI" pages read from disk: run folders, voice profiles, the style sheets, the character poses.
let root: string;
const saved = { ...process.env };

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "ai-admin-"));
  const run = path.join(root, "content-runs", "my-topic");
  fs.mkdirSync(run, { recursive: true });
  fs.writeFileSync(path.join(run, "sources.md"), "x");
  fs.writeFileSync(path.join(run, "weekly-checks.json"), '{"facts":"ok"}');
  fs.writeFileSync(
    path.join(run, "sources.json"),
    JSON.stringify({ gatheredAt: "2026-10-26T05:00:00Z", adapters: { web: { status: "ok", count: 1 } }, sources: [{ id: "web:a", kind: "web", ref: "https://a.example/", url: "https://a.example/", title: "A", date: null, summary: "s", quotes: [] }] }),
  );
  fs.mkdirSync(path.join(root, "voice"));
  fs.writeFileSync(path.join(root, "voice", "developer.md"), "# Voice profile: developer");
  fs.mkdirSync(path.join(root, "content"));
  fs.writeFileSync(path.join(root, "content", "image-style.md"), "# Image style");
  fs.mkdirSync(path.join(root, "public", "media", "character"), { recursive: true });
  fs.writeFileSync(path.join(root, "public", "media", "character", "base.webp"), "");
  fs.mkdirSync(path.join(root, "items", "items", "developer"), { recursive: true });
  fs.writeFileSync(path.join(root, "items", "items", "developer", "live.md"), "---\nstatus: published\n---\n");
  fs.writeFileSync(path.join(root, "items", "items", "developer", "draft.md"), "---\nstatus: draft\n---\n");
  process.env.REPO_ROOT = root;
  process.env.CONTENT_RUNS_DIR = path.join(root, "content-runs");
  process.env.PUBLIC_DIR = path.join(root, "public");
  process.env.CONTENT_DIR = path.join(root, "items");
});

afterEach(() => {
  process.env = { ...saved };
  fs.rmSync(root, { recursive: true, force: true });
});

describe("readRunFolder", () => {
  it("lists the files, the gathered sources and the logs", async () => {
    const f = await readRunFolder("my-topic");
    expect(f?.names.has("sources.md")).toBe(true);
    expect(f?.sources?.map((s) => s.id)).toEqual(["web:a"]);
    expect(f?.gatheredAt).toBe("2026-10-26T05:00:00Z");
    expect(f?.logs.map((l) => l.name)).toEqual(["weekly-checks.json"]);
  });

  it("null for a missing folder and for any slug that is not a plain slug", async () => {
    expect(await readRunFolder("nope")).toBeNull();
    for (const bad of ["../voice", "..", "a/b", "/etc", "My-Topic"]) expect(await readRunFolder(bad)).toBeNull();
  });
});

describe("read-only sheets", () => {
  it("voice profiles: present and missing", async () => {
    const v = await readVoiceProfiles();
    expect(v.find((p) => p.mode === "developer")?.text).toContain("Voice profile");
    expect(v.find((p) => p.mode === "philosopher")?.text).toBeNull();
  });

  it("style sheets and the character poses that exist", async () => {
    const s = await readStyleSheets();
    expect(s.imageStyle).toContain("Image style");
    expect(s.character).toBeNull();
    expect(s.poses).toEqual([{ pose: "base", src: "/media/character/base.webp" }]);
  });
});

describe("the stage-2 item", () => {
  it("published or not, only for a real item path", async () => {
    expect(await isItemPublished("web/content/items/developer/live.md")).toBe(true);
    expect(await isItemPublished("web/content/items/developer/draft.md")).toBe(false);
    expect(await isItemPublished("web/content/items/developer/../../x.md")).toBe(false);
    expect(await isItemPublished(null)).toBe(false);
  });

  it("the editor link", () => {
    expect(editorHref("web/content/items/together/a-b.md")).toBe("/admin/content/item/?mode=together&slug=a-b");
    expect(editorHref("elsewhere/a.md")).toBeNull();
  });
});
