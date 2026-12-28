// r3 R4: scripts/images/hero-from-photos.mjs. Argument handling, output paths, the Codex argument list and the
// HeroPhotos.ts manifest text. Nothing here calls Codex or generates an image. The script is retired (r6 G19: no
// AI images of Yotam): HeroPhotos.ts is deleted and the home uses the guide character (components/guide).
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MAX_PHOTOS,
  PROMPTS,
  REPO,
  SIDES,
  UsageError,
  WEB,
  codexImageArgs,
  heroPhotosModule,
  main,
  manifestPath,
  outputPaths,
  parseArgs,
  promptFileText,
  stateFromDisk,
} from "../../scripts/images/hero-from-photos.mjs";

const OUT = "/Users/someone/Pictures";
const parse = (...a: string[]) => parseArgs(a, { cwd: OUT, repo: "/repo" });

describe("parseArgs", () => {
  it("one photo makes both sides, resolved against cwd", () => {
    expect(parse("me.jpg")).toEqual({
      command: "generate",
      photos: [path.join(OUT, "me.jpg")],
      sides: ["developer", "philosopher"],
      force: false,
      dryRun: false,
    });
  });
  it("several photos, flags in any order, --only in both spellings", () => {
    const r = parse("--force", "a.png", "--only", "philosopher", "/elsewhere/b.WEBP", "--dry-run");
    expect(r).toMatchObject({ command: "generate", sides: ["philosopher"], force: true, dryRun: true });
    expect(r.command === "generate" && r.photos).toEqual([path.join(OUT, "a.png"), "/elsewhere/b.WEBP"]);
    expect(parse("--only=developer", "a.jpeg")).toMatchObject({ sides: ["developer"] });
  });
  it("--sync and --help", () => {
    expect(parse("--sync")).toEqual({ command: "sync" });
    expect(parse("--help")).toEqual({ command: "help" });
    expect(parse("a.jpg", "-h")).toEqual({ command: "help" });
  });
  it.each([
    [[], /at least one photo/],
    [["a.gif"], /\.jpg/],
    [["a.heic"], /\.jpg/],
    [["noext"], /\.jpg/],
    [["--only", "together", "a.jpg"], /developer or philosopher/],
    [["--only"], /developer or philosopher/],
    [["--wat", "a.jpg"], /unknown option/],
    [["--sync", "a.jpg"], /--sync takes no/],
    [["--sync", "--force"], /--sync takes no/],
    [["a.jpg", "./a.jpg"], /given twice/],
    [["a,b.jpg"], /comma/],
    [Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => `p${i}.jpg`), /at most/],
  ])("rejects %j", (argv, msg) => {
    expect(() => parse(...(argv as string[]))).toThrow(UsageError);
    expect(() => parse(...(argv as string[]))).toThrow(msg);
  });
  it("refuses a photo inside the repository: public/ would publish it, the repo would commit or mirror it", () => {
    for (const p of ["/repo/web/public/media/hero/me.jpg", "/repo/photos/me.png", "/repo/me.webp"]) {
      expect(() => parseArgs([p], { cwd: OUT, repo: "/repo" })).toThrow(/inside the repository/);
    }
    expect(() => parseArgs(["me.jpg"], { cwd: "/repo/web", repo: "/repo" })).toThrow(/inside the repository/);
    // a sibling folder whose name merely starts with the repo's is outside it
    expect(parseArgs(["/repo-photos/me.jpg"], { cwd: OUT, repo: "/repo" })).toMatchObject({ command: "generate" });
  });
  it("by default the repository is this worktree", () => {
    expect(REPO).toBe(path.resolve(WEB, ".."));
    expect(() => parseArgs([path.join(WEB, "public/me.jpg")])).toThrow(/inside the repository/);
  });
});

describe("outputPaths", () => {
  it("each side's webp is public/media/hero/me-<side>.webp, its prompt is outside public/", () => {
    for (const side of SIDES) {
      const o = outputPaths(side, { web: "/w" });
      expect(o.webp).toBe(`/w/public/media/hero/me-${side}.webp`);
      expect(o.src).toBe(`/media/hero/me-${side}.webp`);
      expect(o.prompt).toBe(`/w/scripts/images/proposed/hero-me-${side}/hero.prompt.txt`);
      expect(o.prompt).not.toMatch(/\/public\//);
      // images-staging.test: public/media/hero holds only [a-z-]+.webp
      expect(path.basename(o.webp)).toMatch(/^[a-z-]+\.webp$/);
    }
    expect(() => outputPaths("together", { web: "/w" })).toThrow(UsageError);
    expect(manifestPath({ web: "/w" })).toBe("/w/src/components/home/HeroPhotos.ts");
  });
});

describe("codexImageArgs", () => {
  const photos = ["/p/a.jpg", "/p/b.png"];
  const args = codexImageArgs(PROMPTS.developer, photos, "/tmp/scratch");
  it("attaches every photo right after --image and ends the variadic list with a flag", () => {
    const i = args.indexOf("--image");
    expect(args.slice(i + 1, i + 1 + photos.length)).toEqual(photos);
    expect(args[i + 1 + photos.length]).toBe("-s");
    expect(args.filter((a) => a === "--image")).toHaveLength(1);
  });
  it("read-only sandbox in the scratch dir, image generation on, the prompt last after -C <dir>", () => {
    expect(args.slice(0, 5)).toEqual(["exec", "--json", "--skip-git-repo-check", "--enable", "image_generation"]);
    expect(args[args.indexOf("-s") + 1]).toBe("read-only");
    expect(args.at(-3)).toBe("-C");
    expect(args.at(-2)).toBe("/tmp/scratch");
    expect(args.at(-1)).toContain(PROMPTS.developer);
    expect(args.at(-1)!.startsWith("-")).toBe(false);
  });
  it("refuses an empty photo list", () => {
    expect(() => codexImageArgs(PROMPTS.developer, [], "/tmp/x")).toThrow(UsageError);
  });
});

describe("prompts", () => {
  it("both treatments: playful parody, no text in the image, kind to the subject", () => {
    expect(PROMPTS.developer).toMatch(/AI commander/);
    expect(PROMPTS.philosopher).toMatch(/The Thinker/);
    for (const side of SIDES) {
      expect(PROMPTS[side]).toMatch(/no text, letters, numbers/);
      expect(PROMPTS[side]).toMatch(/self-deprecating/);
      expect(PROMPTS[side]).toMatch(/never mocking/);
      expect(PROMPTS[side]).toMatch(/4:5/);
    }
  });
  it("the stored prompt file names the side and the prompt, and no source photo", () => {
    const t = promptFileText("philosopher", new Date("2026-10-23T10:00:00Z"));
    expect(t).toContain("me-philosopher.webp, generated 2026-10-23");
    expect(t).toContain(PROMPTS.philosopher);
    expect(t).not.toMatch(/\.(jpe?g|png)\b/i);
  });
});

describe("HeroPhotos.ts manifest", () => {
  it("is generated text for a state", () => {
    const t = heroPhotosModule({ developer: "/media/hero/me-developer.webp?v=abc", philosopher: null });
    expect(t).toContain('developer: "/media/hero/me-developer.webp?v=abc",');
    expect(t).toContain("philosopher: null,");
    expect(t).toMatch(/^\/\/ GENERATED/);
  });
  it("stateFromDisk hashes each existing file and leaves the missing side null", async () => {
    const files = new Map([["/w/public/media/hero/me-philosopher.webp", Buffer.from("x")]]);
    const s = await stateFromDisk({ web: "/w", read: async (f: string) => { if (!files.has(f)) throw new Error("ENOENT"); return files.get(f)!; } });
    expect(s.developer).toBeNull();
    expect(s.philosopher).toMatch(/^\/media\/hero\/me-philosopher\.webp\?v=[0-9a-f]{10}$/);
  });
});

describe("main", () => {
  it("usage errors exit 2 before anything runs; a missing photo is a usage error", async () => {
    const err = console.error;
    console.error = () => {};
    try {
      expect(await main([])).toBe(2);
      expect(await main(["a.gif"])).toBe(2);
      expect(await main(["/nonexistent-dir-for-test/me.jpg", "--dry-run"])).toBe(2);
    } finally {
      console.error = err;
    }
  });
});
