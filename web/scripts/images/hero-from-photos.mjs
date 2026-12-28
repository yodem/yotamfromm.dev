#!/usr/bin/env node
// RETIRED 2026-10-24 (r6 G19): no AI-generated image of Yotam, and no likeness of him, is made from now on. The
// home's mode images are the guide character (content/character.md, scripts/images/character.mjs,
// components/guide/Guide.tsx), and the only picture of Yotam is his original photo, resized and compressed only (G20).
// me-developer.webp and me-philosopher.webp were deleted from public/. This script is kept for the record and is
// unused: generation is refused (exit 2); only --help, --dry-run and --sync still work.
//
// The home hero's two pictures from Yotam's OWN photos (r3 R4): a humorous, tasteful, self-deprecating treatment
// through local Codex image generation. Developer: a playful terminal-wizard parody. Philosopher: a playful
// bearded-sage-at-the-study-desk parody. No text in either image. Node >= 22.18 (type stripping loads the .ts modules).
//
//   node web/scripts/images/hero-from-photos.mjs [--only developer|philosopher] [--force] [--dry-run] <photo...>
//   node web/scripts/images/hero-from-photos.mjs --sync
//
//   <photo...>   1-4 photos of Yotam (.jpg .jpeg .png .webp). Every photo goes to both treatments as a likeness
//                reference; more angles give a closer likeness. Keep them OUTSIDE this repository (e.g. ~/Pictures):
//                the script refuses a photo inside the repo, so an original can never be committed, published from
//                public/, or copied to another machine by a worktree mirror.
//   --only S     make only one side (developer or philosopher).
//   --force      replace an existing me-<side>.webp (without it the script stops before calling Codex).
//   --dry-run    print the prompts, the Codex arguments and the output paths; generate nothing, write nothing.
//   --sync       rewrite src/components/home/HeroPhotos.ts from the files that exist in public/media/hero/ (use it
//                after adding or deleting a me-<side>.webp by hand). The hero reads that file to decide photo or
//                placeholder for each side.
//
// Writes, per side: web/public/media/hero/me-<side>.webp (4:5, 1024 x 1280 at most, under the 200 KB cap) and the
// exact prompt to web/scripts/images/proposed/hero-me-<side>/hero.prompt.txt (never under public/). Then it rewrites
// HeroPhotos.ts. A failed side writes nothing at all, so no fallback can ever be shown as if it were the photo.
//
// Privacy: the source photos are read only by the local Codex CLI (`codex exec --image`), which sends them to its
// own image model as part of that one request, exactly like a cover generation. This script never copies, uploads,
// renames or logs them anywhere else, and writes no source path into any file. Run it yourself on the machine that
// holds the photos, NOT through a remote mirror script.
// Untested end to end: the unit tests cover arguments, paths, the Codex argument list and the manifest; whether
// Codex's image tool keeps a good likeness from an attached photo is something to judge by LOOKING at the result.
// Re-run with --force until both are funny and kind; delete a result and run --sync to go back to the placeholder.
//
// exit 0: done   exit 1: generation failed   exit 2: usage or input error
import { createHash } from "node:crypto";
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const REPO = path.resolve(WEB, "..");

export const SIDES = /** @type {const} */ (["developer", "philosopher"]);
export const PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
export const MAX_PHOTOS = 4;
/** Portrait 4:5, DESIGN.md --photo-ratio (retired with HeroCopy.ts, r6 G19). */
export const OUTPUT_SIZE = { width: 1024, height: 1280 };
export const SIZE_CAP_BYTES = 200 * 1024;

const SHARED =
  "The attached photo(s) all show the same real man; he asked for this caricature of himself. Use them only as the " +
  "reference for his face, hair and build, and keep him recognisable and likeable; any humour is " +
  "gentle and self-deprecating, never mocking his looks. Style: a clean, witty editorial illustration with soft " +
  "light and simple shapes, not photorealistic, not glossy, not sentimental. Portrait orientation, 4:5. He is " +
  "his face is clearly visible and recognisable, but the scene around him stays rich and interesting. Absolutely no text, letters, numbers, logos, " +
  "watermarks or readable code anywhere in the image. No other people.";

/** The two treatments. Stored here (versioned) and written beside each result at run time. */
export const PROMPTS = {
  developer:
    "A cinematic scene of an AI commander: he flies in a stormy night sky above a vast dark city, seen from " +
    "the waist up, filling about half of the image height, arms outstretched in command, his face clearly visible " +
    "and recognisable, stern and serious, not smiling, a glow of electric-blue lightning in his eyes. Around and " +
    "below him a large swarm of small robot agents and glowing abstract terminal panels (shapes only, nothing " +
    "readable) streams out in every direction at his command, leaving light trails. Muted palette: deep ink blue, slate, a little electric teal and sparse amber sparks. " +
    SHARED,
  philosopher:
    "A quiet, atmospheric scene in the spirit of Rodin's The Thinker: he sits on top of a tall stack of old books " +
    "(blank spines) in that famous pose, chin resting on the back of his hand, elbow on his knee, head slightly " +
    "bowed but his face clearly visible, lit and recognisable, serious and absorbed. He fills about half of the " +
    "image height, seen from the knees up at a three-quarter angle. Behind him a dim library hall with tall shelves " +
    "fading into soft mist and one shaft of light falling on him. Nearly monochrome palette: warm greys, stone and faded sepia, with only a hint of muted red on " +
    "a few book spines. No religious symbols or ritual objects. " +
    SHARED,
};

const RULES =
  "Use your image generation tool to create exactly one image from the prompt below, using the attached image(s) " +
  "as the likeness reference. Do not run shell commands, do not read or edit files, and do not ask questions. " +
  "When the image exists, reply with the single word: done.";

export class UsageError extends Error {}

const isInside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

/**
 * Parse the command line. Pure: resolves paths against `cwd`, checks them by name only (existence is checked in
 * main). Throws UsageError on anything wrong.
 * @returns {{ command: "help" } | { command: "sync" } | { command: "generate", photos: string[], sides: string[], force: boolean, dryRun: boolean }}
 */
export function parseArgs(argv, { cwd = process.cwd(), repo = REPO } = {}) {
  let only;
  let force = false;
  let dryRun = false;
  let sync = false;
  const photos = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return { command: "help" };
    else if (a === "--force") force = true;
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--sync") sync = true;
    else if (a === "--only" || a.startsWith("--only=")) {
      const v = a === "--only" ? argv[(i += 1)] : a.slice("--only=".length);
      if (!SIDES.includes(v)) throw new UsageError(`--only takes developer or philosopher, not "${v ?? ""}"`);
      only = v;
    } else if (a.startsWith("-")) throw new UsageError(`unknown option ${a}`);
    else photos.push(a);
  }
  if (sync) {
    if (photos.length || only || force || dryRun) throw new UsageError("--sync takes no photos or other options");
    return { command: "sync" };
  }
  if (photos.length === 0) throw new UsageError("give at least one photo of yourself");
  if (photos.length > MAX_PHOTOS) throw new UsageError(`at most ${MAX_PHOTOS} photos (got ${photos.length})`);
  const resolved = photos.map((p) => path.resolve(cwd, p));
  const seen = new Set();
  for (const p of resolved) {
    const ext = path.extname(p).toLowerCase();
    if (!PHOTO_EXTENSIONS.includes(ext)) throw new UsageError(`${path.basename(p)}: use a ${PHOTO_EXTENSIONS.join(" ")} photo`);
    // codex --image splits its values on commas
    if (p.includes(",")) throw new UsageError(`${path.basename(p)}: rename the photo or its folder without a comma`);
    if (isInside(p, repo)) {
      throw new UsageError(
        `${path.basename(p)} is inside the repository; move your photos outside it (e.g. ~/Pictures) so an original is never committed, published or mirrored`,
      );
    }
    if (seen.has(p)) throw new UsageError(`${path.basename(p)} is given twice`);
    seen.add(p);
  }
  return { command: "generate", photos: resolved, sides: only ? [only] : [...SIDES], force, dryRun };
}

/** Where one side's files go. `src` is the public URL the hero uses (before the ?v= hash). */
export function outputPaths(side, { web = WEB } = {}) {
  if (!SIDES.includes(side)) throw new UsageError(`unknown side ${side}`);
  return {
    webp: path.join(web, "public", "media", "hero", `me-${side}.webp`),
    src: `/media/hero/me-${side}.webp`,
    prompt: path.join(web, "scripts", "images", "proposed", `hero-me-${side}`, "hero.prompt.txt"),
  };
}

export const manifestPath = ({ web = WEB } = {}) => path.join(web, "src", "components", "home", "HeroPhotos.ts");

/**
 * `codex exec` arguments for one side. `--image` is variadic, so the photos come right after it and `-s` ends the
 * list; the prompt is the last argument, after `-C <workdir>`.
 */
export function codexImageArgs(prompt, photos, workdir) {
  if (!photos.length) throw new UsageError("no photos");
  return [
    "exec",
    "--json",
    "--skip-git-repo-check",
    "--enable",
    "image_generation",
    "--image",
    ...photos,
    "-s",
    "read-only",
    "-C",
    workdir,
    `${RULES}\n\n${prompt}`,
  ];
}

/** The prompt file's text: the side, the date and the exact prompt. No source photo name or path. */
export function promptFileText(side, now = new Date()) {
  return `# hero me-${side}.webp, generated ${now.toISOString().slice(0, 10)} by scripts/images/hero-from-photos.mjs\n# rules sent before the prompt:\n${RULES}\n\n${PROMPTS[side]}\n`;
}

/** HeroPhotos.ts for a state { developer: src|null, philosopher: src|null }. */
export function heroPhotosModule(state) {
  const v = (s) => (state[s] ? JSON.stringify(state[s]) : "null");
  return [
    "// GENERATED by scripts/images/hero-from-photos.mjs (run it, or `--sync` after adding the files by hand). Do not edit.",
    "// Each side is the public src of Yotam's own photo after the humorous treatment, or null while it does not exist",
    "// yet (the hero then shows the placeholder frame). The ?v= is the file's content hash, so a new photo is not cached.",
    "export const HERO_PHOTOS: { developer: string | null; philosopher: string | null } = {",
    `  developer: ${v("developer")},`,
    `  philosopher: ${v("philosopher")},`,
    "};",
    "",
  ].join("\n");
}

/** The manifest state from the files on disk: each existing me-<side>.webp, with a short content hash. */
export async function stateFromDisk({ web = WEB, read = (f) => readFile(f) } = {}) {
  const state = { developer: null, philosopher: null };
  for (const side of SIDES) {
    const { webp, src } = outputPaths(side, { web });
    const buf = await read(webp).catch(() => null);
    if (buf) state[side] = `${src}?v=${createHash("sha256").update(buf).digest("hex").slice(0, 10)}`;
  }
  return state;
}

async function sync() {
  const state = await stateFromDisk();
  await writeFile(manifestPath(), heroPhotosModule(state));
  for (const side of SIDES) console.log(`${side}: ${state[side] ? state[side] : "placeholder (no me-" + side + ".webp)"}`);
}

const exists = (p) => access(p).then(() => true, () => false);

async function generateSide(side, photos, deps) {
  const { codex, findGeneratedImage, encodeWebpUnderCap } = deps;
  const out = outputPaths(side);
  const workdir = await mkdtemp(path.join(os.tmpdir(), `hero-${side}-`));
  try {
    const started = Date.now();
    console.log(`${side}: asking Codex (this takes a few minutes)...`);
    const r = await codex.run(codex.bin, codexImageArgs(PROMPTS[side], photos, workdir), { cwd: workdir, timeoutMs: codex.timeoutMs });
    if (r.code !== 0) throw new Error(`codex exit ${r.code}: ${r.stderr.trim().slice(-300)}`);
    const file = await findGeneratedImage(r.stdout, started, codex);
    if (!file) throw new Error("codex finished but no new image was found in ~/.codex/generated_images");
    const enc = await encodeWebpUnderCap(await codex.readFile(file), { ...OUTPUT_SIZE, capBytes: SIZE_CAP_BYTES });
    if (enc.buffer.length > SIZE_CAP_BYTES) throw new Error(`encoded image is over the cap (${enc.buffer.length} bytes)`);
    await mkdir(path.dirname(out.webp), { recursive: true });
    await mkdir(path.dirname(out.prompt), { recursive: true });
    const tmp = `${out.webp}.tmp-${process.pid}`;
    await writeFile(tmp, enc.buffer);
    await rename(tmp, out.webp);
    await writeFile(out.prompt, promptFileText(side));
    console.log(`${side}: wrote ${path.relative(REPO, out.webp)} (${enc.width}x${enc.height}, q${enc.quality}, ${Math.round(enc.buffer.length / 1024)} KB)`);
  } finally {
    await rm(workdir, { recursive: true, force: true });
  }
}

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error(
    "usage: node web/scripts/images/hero-from-photos.mjs [--only developer|philosopher] [--force] [--dry-run] <photo...>\n" +
      "       node web/scripts/images/hero-from-photos.mjs --sync",
  );
}

export async function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      usage(e.message);
      return 2;
    }
    throw e;
  }
  if (args.command === "help") {
    usage();
    return 0;
  }
  if (args.command === "sync") {
    await sync();
    return 0;
  }
  if (!args.dryRun) {
    usage("retired (r6 G19): no AI image or likeness of Yotam is generated any more; see content/character.md");
    return 2;
  }
  for (const p of args.photos) {
    if (!(await exists(p))) {
      usage(`no photo at ${p}`);
      return 2;
    }
  }
  for (const side of args.sides) {
    const out = outputPaths(side);
    if (!args.force && !args.dryRun && (await exists(out.webp))) {
      usage(`${path.relative(REPO, out.webp)} exists; add --force to replace it`);
      return 2;
    }
  }
  if (args.dryRun) {
    for (const side of args.sides) {
      const out = outputPaths(side);
      console.log(`--- ${side}\nwebp:   ${out.webp}\nprompt: ${out.prompt}\ncodex ${codexImageArgs(PROMPTS[side], args.photos, "<scratch dir>").map((a) => JSON.stringify(a)).join(" ")}\n`);
    }
    return 0;
  }
  const { codexAvailable, findGeneratedImage, nodeCodexDeps } = await import("../../src/lib/images/codex.ts");
  const { encodeWebpUnderCap } = await import("../../src/lib/images/encode.ts");
  const codex = nodeCodexDeps(process.env, os.tmpdir());
  const ok = await codexAvailable(codex);
  if (!ok.ok) {
    console.error(`codex is not usable here: ${ok.reason}`);
    return 1;
  }
  let failed = 0;
  for (const side of args.sides) {
    try {
      await generateSide(side, args.photos, { codex, findGeneratedImage, encodeWebpUnderCap });
    } catch (e) {
      failed += 1;
      console.error(`${side}: failed, nothing written: ${e instanceof Error ? e.message : e}`);
    }
  }
  await sync();
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => {
    console.error(e);
    process.exit(1);
  });
}
