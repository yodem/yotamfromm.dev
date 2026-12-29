// Review fix 2026-10-23: proposed covers and their prompts stay out of public/ until the item is published.
// Next serves public/ on every deploy and export-public.mjs copies it wholesale, so a cover or a prompt there leaks
// a draft's title and thesis (and the brief of a hidden project) whatever the item's status.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getItems, getPublished } from "@/lib/items";
import { generateCover, promoteCover, PROPOSED_DIR, type CoverDeps } from "@/lib/images/generate";
import { buildImagePrompt } from "@/lib/images/prompt";
import { ASPECT, SIZE_CAP_BYTES, parsePalettes } from "@/lib/images/palette";
import { placeholderSvg } from "@/lib/images/placeholder";
import { encodeWebpUnderCap } from "@/lib/images/encode";

const WEB = path.resolve(__dirname, "../..");
const PALETTES = parsePalettes(JSON.parse(fs.readFileSync(path.join(WEB, "scripts/images/palettes.json"), "utf8")));
const STYLE = fs.readFileSync(path.join(WEB, "../content/image-style.md"), "utf8");
const briefs = JSON.parse(fs.readFileSync(path.join(WEB, "scripts/images/briefs.json"), "utf8")) as {
  items: Record<string, { hidden?: boolean }>;
};

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const memDeps = (stagingDir: string) => {
  const files = new Map<string, Buffer | string>();
  const d: CoverDeps = {
    stagingDir,
    buildPrompt: buildImagePrompt,
    palettes: PALETTES,
    aspect: ASPECT,
    capBytes: SIZE_CAP_BYTES,
    codex: async () => { throw new Error("should not run"); },
    gemini: async () => { throw new Error("should not run"); },
    placeholderSvg,
    encode: encodeWebpUnderCap,
    mkdir: async () => {},
    writeFile: async (p, data) => { files.set(p, data); },
  };
  return { d, files };
};

const item = {
  slug: "secret-draft",
  mode: "developer" as const,
  title: "כותרת טיוטה",
  centralIdea: "תזה שעוד לא פורסמה",
  concreteImage: "a single brass key lying on a wooden table beside a closed notebook",
  why: "the key the draft says it found",
  alt: "מפתח",
  placeholderAlt: "דוגמה",
};

describe("proposed covers are staged outside public/", () => {
  it("the repo's staging dir is not under public/", () => {
    expect(PROPOSED_DIR.split("/")).not.toContain("public");
  });
  it("generateCover refuses a staging dir under public/", async () => {
    const { d } = memDeps("/repo/web/public/media");
    await expect(generateCover(item, STYLE, { provider: "placeholder" }, d)).rejects.toThrow(/public/);
  });
  it("generateCover writes nothing under public/ and keeps the final public src", async () => {
    const { d, files } = memDeps("/repo/web/scripts/images/proposed");
    const r = await generateCover(item, STYLE, { provider: "placeholder" }, d);
    for (const f of files.keys()) expect(f).not.toMatch(/\/public\//);
    expect([...files.keys()].sort()).toEqual([
      "/repo/web/scripts/images/proposed/secret-draft/cover.prompt.txt",
      "/repo/web/scripts/images/proposed/secret-draft/cover.webp",
    ]);
    expect(r.image.src).toBe("/media/secret-draft/cover.webp");
  });
  it("no prompt file anywhere under web/public, and public/media holds only cover and body media of PUBLISHED items", () => {
    const pub = walk(path.join(WEB, "public"));
    expect(pub.filter((f) => f.endsWith(".prompt.txt"))).toEqual([]);
    const published = new Set(getPublished().map((i) => i.slug));
    const media = pub.filter((f) => f.includes(`${path.sep}media${path.sep}`)).map((f) => path.relative(path.join(WEB, "public", "media"), f));
    // public/media/hero/ holds the home hero's two images (H1): site assets, not item covers. No item may take
    // the slug "hero", so a draft cover can never hide there. (Not "home": the safety gate flags "/home/" paths.)
    expect(getItems({ includeDrafts: true }).some((i) => i.slug === "hero")).toBe(false);
    // public/media/library/ holds images uploaded in the admin editor (src/lib/cms/editor/media.ts): site media, not
    // item covers. No item may take the slug "library" either.
    expect(getItems({ includeDrafts: true }).some((i) => i.slug === "library")).toBe(false);
    // public/media/seats/ holds the openers' pictures (scripts/images/seats.mjs), crops of the character's: the same rule.
    expect(getItems({ includeDrafts: true }).some((i) => i.slug === "seats")).toBe(false);
    for (const f of media) {
      const [slug, file] = f.split(path.sep);
      // public/media/character/ holds the guide character's poses (G21): site assets too, never item covers.
      if (slug === "hero" || slug === "character" || slug === "me" || slug === "library" || slug === "seats") {
        expect(file, f).toMatch(/^[a-z0-9-]+\.webp$/);
        continue;
      }
      // Body media of a published item: cover.webp plus lowercase-named images/video.
      expect(file, f).toMatch(/^(cover\.webp|[a-z0-9-]+\.(webp|png|jpe?g|avif|gif|mp4|webm))$/);
      expect(published.has(slug), `${slug} is not published but its cover is public`).toBe(true);
    }
  });
  it("no hidden brief has anything under public/media", () => {
    for (const [slug, b] of Object.entries(briefs.items)) {
      if (b.hidden) expect(fs.existsSync(path.join(WEB, "public/media", slug)), slug).toBe(false);
    }
  });
});

describe("promoteCover", () => {
  const io = () => {
    const copies: Array<[string, string]> = [];
    return {
      copies,
      deps: {
        stagingDir: "/repo/web/scripts/images/proposed",
        publicMediaDir: "/repo/web/public/media",
        mkdir: async () => {},
        copyFile: async (from: string, to: string) => { copies.push([from, to]); },
      },
    };
  };
  it("refuses a draft item", async () => {
    const { deps, copies } = io();
    await expect(promoteCover({ slug: "secret-draft", status: "draft" }, deps)).rejects.toThrow(/published/);
    expect(copies).toEqual([]);
  });
  it("refuses an unsafe slug", async () => {
    const { deps } = io();
    await expect(promoteCover({ slug: "../x", status: "published" }, deps)).rejects.toThrow(/slug/);
  });
  it("copies only cover.webp (never the prompt) for a published item", async () => {
    const { deps, copies } = io();
    await promoteCover({ slug: "secret-draft", status: "published" }, deps);
    expect(copies).toEqual([
      ["/repo/web/scripts/images/proposed/secret-draft/cover.webp", "/repo/web/public/media/secret-draft/cover.webp"],
    ]);
  });
});
