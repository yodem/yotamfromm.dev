// The Phase 4 image pipeline: the prompt builder, the provider switch, the Codex adapter's fallback, the
// deterministic placeholder and the WebP size cap. Nothing here touches the network or shells out.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ContentItem, MODES } from "@/lib/schema";
import { buildImagePrompt, parseStyleGuide, variantColours } from "@/lib/images/prompt";
import { ASPECT, SIZE_CAP_BYTES, parsePalettes } from "@/lib/images/palette";
import { placeholderSvg } from "@/lib/images/placeholder";
import { encodeWebpUnderCap } from "@/lib/images/encode";
import { resolveImageProvider, selectImageProvider } from "@/lib/images/providers";
import { codexAvailable, generateWithCodex, findGeneratedImage, type CodexDeps } from "@/lib/images/codex";
import { geminiImageAdapter } from "@/lib/images/gemini";
import { generateCover, type CoverDeps } from "@/lib/images/generate";

const REPO = path.resolve(__dirname, "../../..");
const STYLE = fs.readFileSync(path.join(REPO, "content/image-style.md"), "utf8");
const PALETTES = parsePalettes(JSON.parse(fs.readFileSync(path.join(REPO, "web/scripts/images/palettes.json"), "utf8")));
const input = {
  title: "שניים טובים מן האחד",
  centralIdea: "two tables side by side: study and tools",
  concreteImage: "two wooden tables standing side by side, one with an open book, one with tools",
  why: "the two tables the piece sets side by side",
};

describe("content/image-style.md", () => {
  it("has the shared sections and one variant per mode", () => {
    const g = parseStyleGuide(STYLE);
    for (const m of MODES) expect(g.variants[m], m).toBeTruthy();
    expect(g.shared).toMatch(/No faces/);
    expect(g.shared).toMatch(/No text/);
    expect(g.shared).toMatch(/likeness of Yotam/);
  });
  it("uses the root DESIGN.md palette per mode", () => {
    const g = parseStyleGuide(STYLE);
    expect(g.variants.philosopher).toMatch(/#C0545D/);
    expect(g.variants.philosopher).toMatch(/#7A1F2B/);
    expect(g.variants.developer).toMatch(/#1E8A73/);
    expect(g.variants.developer).toMatch(/#C98318/);
    expect(g.variants.developer).toMatch(/#4D4DC4/);
    expect(g.variants.developer).toMatch(/#10161D/);
    expect(g.variants.together).toMatch(/#C0545D/);
    expect(g.variants.together).toMatch(/#1E8A73/);
  });
});

describe("scripts/images/palettes.json", () => {
  it("every colour is defined in the root DESIGN.md and named in the style guide", () => {
    const design = fs.readFileSync(path.join(REPO, "DESIGN.md"), "utf8").toUpperCase();
    const guide = STYLE.toUpperCase();
    for (const p of Object.values(PALETTES)) {
      for (const [role, c] of Object.entries(p)) {
        expect(design, role).toContain(c!.toUpperCase());
        if (role !== "surface" && role !== "ink") expect(guide, `${role} ${c}`).toContain(c!.toUpperCase());
      }
    }
  });
  it("rejects a malformed palette", () => {
    expect(() => parsePalettes({ philosopher: { paper: "red" } })).toThrow();
  });
});

describe("buildImagePrompt", () => {
  it("includes the shared style guide, every content field and the matching mode's colours", () => {
    const g = parseStyleGuide(STYLE);
    const p = buildImagePrompt({ ...input, mode: "philosopher" }, STYLE);
    expect(p).toContain(g.shared);
    expect(p).toContain(variantColours(g.variants.philosopher!));
    expect(p).toContain(input.title);
    expect(p).toContain(input.centralIdea);
    expect(p).toContain(input.concreteImage);
    expect(p).toContain(input.why);
    for (const c of ["#FAF6EE", "#C0545D", "#7A1F2B", "#2A211B"]) expect(p).toContain(c);
  });
  it("includes only the matching mode's colours", () => {
    const p = buildImagePrompt({ ...input, mode: "developer" }, STYLE);
    expect(p).toContain("#C98318");
    expect(p).toContain("#4D4DC4");
    expect(buildImagePrompt({ ...input, mode: "philosopher" }, STYLE)).not.toContain("#C98318");
  });
  it("repeats the hard bans at the end of the prompt", () => {
    const p = buildImagePrompt({ ...input, mode: "together" }, STYLE);
    const tail = p.slice(-400);
    expect(tail).toMatch(/no text/i);
    expect(tail).toMatch(/no people/i);
  });
  it("is deterministic", () => {
    expect(buildImagePrompt({ ...input, mode: "together" }, STYLE)).toBe(buildImagePrompt({ ...input, mode: "together" }, STYLE));
  });
  it("refuses an empty field or a guide without the variant", () => {
    expect(() => buildImagePrompt({ ...input, concreteImage: " ", mode: "developer" }, STYLE)).toThrow(/concreteImage/);
    expect(() => buildImagePrompt({ ...input, why: "", mode: "developer" }, STYLE)).toThrow(/why/);
    expect(() => buildImagePrompt({ ...input, mode: "developer" }, "## Family\nx")).toThrow(/variant/i);
  });
});

describe("selectImageProvider / resolveImageProvider", () => {
  it("codex is the default; placeholder and codex select themselves", () => {
    expect(selectImageProvider({})).toBe("codex");
    expect(selectImageProvider({ IMAGE_PROVIDER: "codex" })).toBe("codex");
    expect(selectImageProvider({ IMAGE_PROVIDER: " Placeholder " })).toBe("placeholder");
  });
  it("gemini is built but off: it needs IMAGE_GEMINI_ENABLED=1 and a key", () => {
    expect(() => selectImageProvider({ IMAGE_PROVIDER: "gemini" })).toThrow(/off/);
    expect(() => selectImageProvider({ IMAGE_PROVIDER: "gemini", IMAGE_GEMINI_ENABLED: "1" })).toThrow(/GEMINI_API_KEY/);
    expect(selectImageProvider({ IMAGE_PROVIDER: "gemini", IMAGE_GEMINI_ENABLED: "1", GEMINI_API_KEY: "k" })).toBe("gemini");
  });
  it("rejects unknown and manual values (manual is for Yotam's uploads)", () => {
    expect(() => selectImageProvider({ IMAGE_PROVIDER: "dalle" })).toThrow(/unknown/);
    expect(() => selectImageProvider({ IMAGE_PROVIDER: "manual" })).toThrow(/unknown/);
  });
  it("falls back to the placeholder when codex is unavailable, and says why", () => {
    expect(resolveImageProvider({}, { codexAvailable: true })).toEqual({ provider: "codex" });
    const r = resolveImageProvider({}, { codexAvailable: false });
    expect(r.provider).toBe("placeholder");
    expect(r.fallbackReason).toMatch(/codex/i);
    expect(resolveImageProvider({ IMAGE_PROVIDER: "placeholder" }, { codexAvailable: true })).toEqual({ provider: "placeholder" });
  });
});

function fakeCodex(over: Partial<CodexDeps> = {}): CodexDeps {
  return {
    bin: "/fake/codex",
    home: "/home/x",
    workdir: "/tmp/w",
    timeoutMs: 1000,
    run: async () => ({ code: 0, stdout: "", stderr: "" }),
    listPngs: async () => [],
    readFile: async () => Buffer.from(""),
    exists: async () => true,
    ...over,
  };
}

describe("codex adapter", () => {
  it("is unavailable when the binary is missing or image_generation is off", async () => {
    expect(await codexAvailable(fakeCodex({ exists: async () => false }))).toEqual({ ok: false, reason: expect.stringMatching(/not found/) });
    const off = fakeCodex({
      run: async (_b, args) => ({ code: 0, stdout: args[0] === "features" ? "image_generation  stable  false\n" : "codex-cli 0.163.0", stderr: "" }),
    });
    expect((await codexAvailable(off)).ok).toBe(false);
    const on = fakeCodex({
      run: async (_b, args) => ({ code: 0, stdout: args[0] === "features" ? "image_generation  stable  true\n" : "codex-cli 0.163.0", stderr: "" }),
    });
    expect(await codexAvailable(on)).toEqual({ ok: true });
  });
  it("finds the PNG in the thread's generated_images folder from the JSONL thread id", async () => {
    const stdout = `{"type":"thread.started","thread_id":"abc-123"}\n{"type":"turn.completed"}\n`;
    const found = await findGeneratedImage(stdout, 1000, fakeCodex({
      listPngs: async (dir) => (dir.endsWith("abc-123") ? [{ file: `${dir}/exec-1.png`, mtimeMs: 2000 }] : []),
    }));
    expect(found).toBe("/home/x/.codex/generated_images/abc-123/exec-1.png");
  });
  it("never picks a fresh PNG from another thread when this run produced none", async () => {
    const other = fakeCodex({
      listPngs: async (dir) => (dir.endsWith("generated_images") ? [{ file: `${dir}/other-thread/x.png`, mtimeMs: 5000 }] : dir.includes("other-thread") ? [{ file: `${dir}/x.png`, mtimeMs: 5000 }] : []),
    });
    expect(await findGeneratedImage(`{"type":"turn.completed"}\n`, 1000, other)).toBeUndefined();
    expect(await findGeneratedImage(`{"type":"thread.started","thread_id":"mine"}\n`, 1000, other)).toBeUndefined();
  });
  it("rejects a named .png outside the current thread's folder, or a stale one inside it", async () => {
    const d = fakeCodex({ listPngs: async () => [] });
    const out = `{"type":"thread.started","thread_id":"mine"}\n{"item":{"path":"/etc/x.png"}}\n{"item":{"path":"/home/x/.codex/generated_images/theirs/y.png"}}\n`;
    expect(await findGeneratedImage(out, 1000, d)).toBeUndefined();
    const stale = fakeCodex({ listPngs: async (dir) => (dir.endsWith("mine") ? [{ file: `${dir}/old.png`, mtimeMs: 10 }] : []) });
    expect(await findGeneratedImage(`{"type":"thread.started","thread_id":"mine"}\n{"p":"/home/x/.codex/generated_images/mine/old.png"}\n`, 100000, stale)).toBeUndefined();
  });
  it("accepts a named fresh .png inside the current thread's folder", async () => {
    const d = fakeCodex({ listPngs: async (dir) => (dir.endsWith("mine") ? [{ file: `${dir}/new.png`, mtimeMs: 2000 }] : []) });
    const out = `{"type":"thread.started","thread_id":"mine"}\n{"p":"/home/x/.codex/generated_images/mine/new.png"}\n`;
    expect(await findGeneratedImage(out, 1000, d)).toBe("/home/x/.codex/generated_images/mine/new.png");
  });
  it("throws when codex exits non-zero or makes no image, so the caller falls back", async () => {
    await expect(generateWithCodex("p", fakeCodex({ run: async () => ({ code: 1, stdout: "", stderr: "boom" }) }))).rejects.toThrow(/exit 1/);
    await expect(generateWithCodex("p", fakeCodex())).rejects.toThrow(/no image/);
  });
  it("passes the prompt and enables image_generation without bypassing the sandbox", async () => {
    let seen: string[] = [];
    await generateWithCodex("PROMPT", fakeCodex({ run: async (_b, a) => { seen = a; return { code: 0, stdout: "", stderr: "" }; } })).catch(() => {});
    expect(seen).toContain("exec");
    expect(seen).toContain("--json");
    expect(seen.join(" ")).toMatch(/image_generation/);
    expect(seen.join(" ")).not.toMatch(/dangerously/);
    expect(seen.some((a) => a.includes("PROMPT"))).toBe(true);
  });
});

describe("gemini adapter", () => {
  it("is off without IMAGE_GEMINI_ENABLED=1 and never calls fetch", async () => {
    let called = false;
    const g = geminiImageAdapter({ GEMINI_API_KEY: "k" }, async () => { called = true; return new Response("{}"); });
    await expect(g.generate("p")).rejects.toThrow(/off/);
    expect(called).toBe(false);
  });
  it("when enabled, decodes the inline image from the response", async () => {
    const png = Buffer.from("fakepng");
    const g = geminiImageAdapter({ IMAGE_GEMINI_ENABLED: "1", GEMINI_API_KEY: "k" }, async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: png.toString("base64") } }] } }] })),
    );
    expect((await g.generate("p")).equals(png)).toBe(true);
  });
});

describe("placeholder provider", () => {
  it("is deterministic per slug and differs between slugs", () => {
    const a = placeholderSvg("deterministic-gates", PALETTES.developer, ASPECT);
    expect(placeholderSvg("deterministic-gates", PALETTES.developer, ASPECT)).toBe(a);
    expect(placeholderSvg("hidden-tests-trial", PALETTES.developer, ASPECT)).not.toBe(a);
  });
  it("uses the mode palette and contains no text", () => {
    const s = placeholderSvg("x", PALETTES.philosopher, ASPECT);
    expect(s).toContain(PALETTES.philosopher.paper);
    expect(s).toContain(PALETTES.philosopher.accent);
    expect(s).not.toMatch(/<text|<tspan|<foreignObject|<image/);
    expect(s).toContain(`viewBox="0 0 ${ASPECT.width} ${ASPECT.height}"`);
  });
});

describe("encodeWebpUnderCap", () => {
  it("keeps a worst-case (random noise) 2048px image under the cap, at the site's aspect", async () => {
    const w = 2048, h = 1365;
    const noise = Buffer.alloc(w * h * 3);
    let x = 1;
    for (let i = 0; i < noise.length; i++) { x = (x * 1103515245 + 12345) >>> 0; noise[i] = x >>> 24; }
    const png = await sharp(noise, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
    const out = await encodeWebpUnderCap(png, { ...ASPECT, capBytes: SIZE_CAP_BYTES });
    expect(out.buffer.length).toBeLessThanOrEqual(SIZE_CAP_BYTES);
    const meta = await sharp(out.buffer).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width! / meta.height!).toBeCloseTo(16 / 9, 2);
  }, 30_000);
  it("starts at quality 82 for an easy image", async () => {
    const svg = Buffer.from(placeholderSvg("x", PALETTES.together, ASPECT));
    const out = await encodeWebpUnderCap(svg, { ...ASPECT, capBytes: SIZE_CAP_BYTES });
    expect(out.quality).toBe(82);
    expect(out.buffer.length).toBeLessThanOrEqual(SIZE_CAP_BYTES);
  });
});

function memDeps(over: Partial<CoverDeps> = {}): CoverDeps & { files: Map<string, Buffer | string> } {
  const files = new Map<string, Buffer | string>();
  return {
    files,
    stagingDir: "/stage/covers",
    buildPrompt: buildImagePrompt,
    palettes: PALETTES,
    aspect: ASPECT,
    capBytes: SIZE_CAP_BYTES,
    codex: async () => { throw new Error("should not run"); },
    gemini: async () => { throw new Error("should not run"); },
    placeholderSvg,
    encode: encodeWebpUnderCap,
    mkdir: async () => {},
    writeFile: async (p, d) => { files.set(p, d); },
    ...over,
  };
}

describe("generateCover", () => {
  const item = { slug: "deterministic-gates", mode: "developer" as const, ...input, alt: "תיאור", placeholderAlt: "דוגמה" };
  it("placeholder: writes cover.webp under the cap and cover.prompt.txt, and returns valid image fields", async () => {
    const d = memDeps();
    const r = await generateCover(item, STYLE, { provider: "placeholder" }, d);
    const webp = d.files.get("/stage/covers/deterministic-gates/cover.webp") as Buffer;
    expect(webp.length).toBeLessThanOrEqual(SIZE_CAP_BYTES);
    expect(d.files.get("/stage/covers/deterministic-gates/cover.prompt.txt")).toBe(r.image.prompt);
    expect(r.image).toEqual({ src: "/media/deterministic-gates/cover.webp", alt: "דוגמה", prompt: expect.any(String), provider: "placeholder" });
    expect(ContentItem.shape.image.parse(r.image)).toEqual(r.image);
  });
  it("codex failing at run time falls back to the placeholder and records why", async () => {
    const d = memDeps({ codex: async () => { throw new Error("codex exit 1"); } });
    const r = await generateCover(item, STYLE, { provider: "codex" }, d);
    expect(r.image.provider).toBe("placeholder");
    expect(r.fallbackReason).toMatch(/codex exit 1/);
  });
  it("codex success: the codex image is encoded under the cap with the real alt", async () => {
    const png = await sharp({ create: { width: 1536, height: 1024, channels: 3, background: "#C0545D" } }).png().toBuffer();
    const d = memDeps({ codex: async (p) => { expect(p).toContain(input.concreteImage); return png; } });
    const r = await generateCover(item, STYLE, { provider: "codex" }, d);
    expect(r.image.provider).toBe("codex");
    expect(r.image.alt).toBe("תיאור");
    expect((d.files.get("/stage/covers/deterministic-gates/cover.webp") as Buffer).length).toBeLessThanOrEqual(SIZE_CAP_BYTES);
  });
  it("refuses an unsafe slug", async () => {
    await expect(generateCover({ ...item, slug: "../etc" }, STYLE, { provider: "placeholder" }, memDeps())).rejects.toThrow(/slug/);
  });
});
