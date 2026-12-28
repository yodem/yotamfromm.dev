#!/usr/bin/env node
// The guide character's poses (r6 G21) through Codex image generation. The character is original and is NOT Yotam
// (G19: no AI likeness of him anywhere). Node >= 22.18 (type stripping loads the .ts helpers).
//
//   node web/scripts/images/character.mjs [--pose base|together|developer|philosopher|hint-developer|hint-philosopher|hint-together|hero-wide|hero-tall|hero-sm|hero-md|hero-lg|hero-xl|hero-pano|hero-pano-short|<mode>-404|<mode>-403|<mode>-500 (mode: home, developer, philosopher, together)|admin-403|all] [--force] [--dry-run] [--no-ref]
//   node web/scripts/images/character.mjs --sync
//
//   --pose P     one pose, or all (default all). all makes base first, then the others with base as the reference.
//   --force      replace an existing <pose>.webp (without it an existing pose is skipped).
//   --dry-run    print the prompts and the output paths; call nothing, write nothing.
//   --no-ref     do not attach base.webp as the model reference (base itself never gets one).
//   --sync       rewrite src/components/guide/character-manifest.ts from the files in public/media/character/.
//
// The prompts live in content/character.md (`## Prompt: <name>` sections, each a fenced text block): `shared`, then
// the pose's own. They are versioned there; the manifest records the hash of the exact prompt each pose was made with.
// Writes web/public/media/character/<pose>.webp (≤ 200 KB) and the manifest. A failed pose writes nothing.
// Runs on the dev server through scripts/remote.sh (Codex is logged in there), e.g.
//   MIRROR=r6-character PULL="web/public/media/character web/src/components/guide" scripts/remote.sh wt-r6 \
//     'cd web && CODEX_BIN=<path to codex> node scripts/images/character.mjs --pose base'
//
// exit 0: done   exit 1: generation failed   exit 2: usage or input error
import { createHash } from "node:crypto";
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const REPO = path.resolve(WEB, "..");
export const SHEET = path.join(REPO, "content", "character.md");

// Data-driven (r8 B10): a pose is a name plus a size; add one here and a `## Prompt: <name>` section in the sheet.
// The figures are 4:5; every hint-* pose is the 1:1 portrait in the hint's circle (src/components/guide/characters.ts maps
// each mode to its figure and hint pose).
const FIGURE_SIZE = { width: 1024, height: 1280 };
const HINT_SIZE = { width: 512, height: 512 };
const ERROR_MODES = ["home", "developer", "philosopher", "together"];
export const SIZES = {
  base: FIGURE_SIZE,
  together: FIGURE_SIZE,
  developer: FIGURE_SIZE,
  philosopher: FIGURE_SIZE,
  "hint-developer": HINT_SIZE,
  "hint-philosopher": HINT_SIZE,
  "hint-together": HINT_SIZE,
  // r9c (F298): the home hero is one wide image of the two characters
  "hero-wide": { width: 1600, height: 900 },
  // the phone's hero: the same scene composed for a tall screen (1:2, cover-cropped to any phone from 9:16 to 9:21)
  "hero-tall": { width: 900, height: 1800 },
  // r11: one picture per breakpoint band and screen shape (HomeHero.tsx BANDS): sm and md tall screens, lg near-square
  // to 7:5 below 80rem, pano 16:9 and wider (widescreens, a phone held sideways), xl everything else
  "hero-sm": { width: 1000, height: 1500 },
  "hero-md": { width: 1200, height: 1600 },
  "hero-lg": { width: 1600, height: 1200 },
  "hero-xl": { width: 1920, height: 1200 },
  "hero-pano": { width: 2000, height: 1000 },
  // r12: the same widened scene with the scene smaller and lower, for short wide screens (a phone held sideways)
  "hero-pano-short": { width: 2000, height: 1000 },
  // error pages: <mode>-404 confused, <mode>-403 blocking the way, <mode>-500 sick (src/components/errors/poses.ts
  // falls back to the mode's own pose until a file exists), and the admin's 403
  ...Object.fromEntries(ERROR_MODES.flatMap((m) => ["404", "403", "500"].map((c) => [`${m}-${c}`, FIGURE_SIZE]))),
  "admin-403": FIGURE_SIZE,
};
export const POSES = /** @type {const} */ (Object.keys(SIZES));
export const SIZE_CAP_BYTES = 200 * 1024;

const RULES =
  "Use your image generation tool to create exactly one image from the prompt below. Do not run shell commands, do " +
  "not read or edit files, and do not ask questions. When the image exists, reply with the single word: done.";
const RULES_REF =
  "Use your image generation tool to create exactly one image from the prompt below, using the attached image as the " +
  "model reference for the character. Do not run shell commands, do not read or edit files, and do not ask " +
  "questions. When the image exists, reply with the single word: done.";

export class UsageError extends Error {}

/** The `## Prompt: <name>` sections of the style sheet: { shared, base, ... } (whitespace collapsed). */
export function parseSheet(md) {
  const out = {};
  for (const m of md.matchAll(/^## Prompt: ([\w-]+)\s*\n+```text\n([\s\S]*?)```/gm)) {
    out[m[1]] = m[2].replace(/\s+/g, " ").trim();
  }
  for (const k of ["shared", ...POSES]) if (!out[k]) throw new UsageError(`content/character.md has no "## Prompt: ${k}" text block`);
  return out;
}

/** The exact prompt for one pose (rules excluded). */
export function posePrompt(sheet, pose) {
  if (!POSES.includes(pose)) throw new UsageError(`unknown pose ${pose}`);
  return `${sheet.shared}\n\n${sheet[pose]}`;
}

export const promptHash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12);

export function parseArgs(argv) {
  let pose = "all";
  let force = false;
  let dryRun = false;
  let ref = true;
  let sync = false;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return { command: "help" };
    else if (a === "--force") force = true;
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--no-ref") ref = false;
    else if (a === "--sync") sync = true;
    else if (a === "--pose" || a.startsWith("--pose=")) {
      const v = a === "--pose" ? argv[(i += 1)] : a.slice("--pose=".length);
      if (v !== "all" && !POSES.includes(v)) throw new UsageError(`--pose takes ${POSES.join("|")}|all, not "${v ?? ""}"`);
      pose = v;
    } else throw new UsageError(`unknown argument ${a}`);
  }
  if (sync) {
    if (force || dryRun || !ref || pose !== "all") throw new UsageError("--sync takes no other options");
    return { command: "sync" };
  }
  return { command: "generate", poses: pose === "all" ? [...POSES] : [pose], force, dryRun, ref };
}

export function outputPaths(pose, { web = WEB } = {}) {
  if (!POSES.includes(pose)) throw new UsageError(`unknown pose ${pose}`);
  return { webp: path.join(web, "public", "media", "character", `${pose}.webp`), src: `/media/character/${pose}.webp` };
}

export const manifestPath = ({ web = WEB } = {}) => path.join(web, "src", "components", "guide", "character-manifest.ts");

/** `codex exec` arguments. With a reference, `--image` comes before `-s` (it is variadic); the prompt is last. */
export function codexArgs(prompt, workdir, refPng) {
  return [
    "exec",
    "--json",
    "--skip-git-repo-check",
    "--enable",
    "image_generation",
    ...(refPng ? ["--image", refPng] : []),
    "-s",
    "read-only",
    "-C",
    workdir,
    `${refPng ? RULES_REF : RULES}\n\n${prompt}`,
  ];
}

/**
 * character-manifest.ts for a state { pose: { src, width, height, prompt } | null }. `prompt` is the hash of the
 * prompt the file was made with (kept from the previous manifest on --sync).
 */
export function manifestModule(state) {
  const lines = [
    "// GENERATED by scripts/images/character.mjs (run it, or `--sync`). Do not edit.",
    "// Each pose of the guide character (content/character.md): its public src with a content-hash ?v=, its pixel size",
    "// and the hash of the prompt it was made with; null while the file does not exist.",
    "export type CharacterPose = " + POSES.map((p) => JSON.stringify(p)).join(" | ") + ";",
    "export interface CharacterImage { src: string; width: number; height: number; prompt: string }",
    "export const CHARACTER: Record<CharacterPose, CharacterImage | null> = {",
  ];
  for (const p of POSES) lines.push(`  ${JSON.stringify(p)}: ${state[p] ? JSON.stringify(state[p]) : "null"},`);
  lines.push("};", "");
  return lines.join("\n");
}

/** The previous manifest's prompt hashes, read from the file's JSON values. */
export function previousHashes(text) {
  const out = {};
  for (const m of (text ?? "").matchAll(/^\s+"?([\w-]+)"?: (\{.*\}),$/gm)) {
    try {
      out[m[1]] = JSON.parse(m[2]).prompt;
    } catch {
      /* ignore */
    }
  }
  return out;
}

async function sharpMeta(buf) {
  const { default: sharp } = await import("sharp");
  const m = await sharp(buf).metadata();
  return { width: m.width ?? 0, height: m.height ?? 0 };
}

export async function stateFromDisk({ web = WEB, read = (f) => readFile(f), meta = sharpMeta, hashes = {} } = {}) {
  const state = {};
  for (const p of POSES) {
    const { webp, src } = outputPaths(p, { web });
    const buf = await read(webp).catch(() => null);
    if (!buf) {
      state[p] = null;
      continue;
    }
    const { width, height } = await meta(buf);
    state[p] = { src: `${src}?v=${createHash("sha256").update(buf).digest("hex").slice(0, 10)}`, width, height, prompt: hashes[p] ?? "" };
  }
  return state;
}

async function writeManifest(newHashes = {}) {
  const prev = previousHashes(await readFile(manifestPath(), "utf8").catch(() => ""));
  const state = await stateFromDisk({ hashes: { ...prev, ...newHashes } });
  await mkdir(path.dirname(manifestPath()), { recursive: true });
  await writeFile(manifestPath(), manifestModule(state));
  for (const p of POSES) console.log(`${p}: ${state[p] ? `${state[p].src} ${state[p].width}x${state[p].height}` : "missing"}`);
}

const exists = (p) => access(p).then(() => true, () => false);

async function generatePose(pose, sheet, deps, { ref }) {
  const { codex, findGeneratedImage, encodeWebpUnderCap, sharp } = deps;
  const out = outputPaths(pose);
  const prompt = posePrompt(sheet, pose);
  const workdir = await mkdtemp(path.join(os.tmpdir(), `character-${pose}-`));
  try {
    let refPng;
    const base = outputPaths("base").webp;
    if (ref && pose !== "base" && (await exists(base))) {
      refPng = path.join(workdir, "reference.png");
      await sharp(await readFile(base)).png().toFile(refPng);
    }
    const started = Date.now();
    console.log(`${pose}: asking Codex${refPng ? " (base.webp as reference)" : ""}...`);
    const r = await codex.run(codex.bin, codexArgs(prompt, workdir, refPng), { cwd: workdir, timeoutMs: codex.timeoutMs });
    if (r.code !== 0) throw new Error(`codex exit ${r.code}: ${r.stderr.trim().slice(-300)}`);
    const file = await findGeneratedImage(r.stdout, started, codex);
    if (!file) throw new Error("codex finished but no new image was found in ~/.codex/generated_images");
    const enc = await encodeWebpUnderCap(await codex.readFile(file), { ...SIZES[pose], capBytes: SIZE_CAP_BYTES });
    if (enc.buffer.length > SIZE_CAP_BYTES) throw new Error(`encoded image is over the cap (${enc.buffer.length} bytes)`);
    await mkdir(path.dirname(out.webp), { recursive: true });
    const tmp = `${out.webp}.tmp-${process.pid}`;
    await writeFile(tmp, enc.buffer);
    await rename(tmp, out.webp);
    console.log(`${pose}: wrote ${path.relative(REPO, out.webp)} (${enc.width}x${enc.height}, q${enc.quality}, ${Math.round(enc.buffer.length / 1024)} KB)`);
    return promptHash(prompt);
  } finally {
    await rm(workdir, { recursive: true, force: true });
  }
}

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error(
    `usage: node web/scripts/images/character.mjs [--pose ${POSES.join("|")}|all] [--force] [--dry-run] [--no-ref]\n` +
      "       node web/scripts/images/character.mjs --sync",
  );
}

export async function main(argv = process.argv.slice(2)) {
  let args;
  let sheet;
  try {
    args = parseArgs(argv);
    if (args.command === "generate") sheet = parseSheet(await readFile(SHEET, "utf8"));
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
    await writeManifest();
    return 0;
  }
  if (args.dryRun) {
    for (const p of args.poses) console.log(`--- ${p} -> ${outputPaths(p).webp} (prompt ${promptHash(posePrompt(sheet, p))})\n${posePrompt(sheet, p)}\n`);
    return 0;
  }
  const { codexAvailable, findGeneratedImage, nodeCodexDeps } = await import("../../src/lib/images/codex.ts");
  const { encodeWebpUnderCap } = await import("../../src/lib/images/encode.ts");
  const { default: sharp } = await import("sharp");
  const codex = nodeCodexDeps(process.env, os.tmpdir());
  const ok = await codexAvailable(codex);
  if (!ok.ok) {
    console.error(`codex is not usable here: ${ok.reason}`);
    return 1;
  }
  let failed = 0;
  const hashes = {};
  for (const p of args.poses) {
    if (!args.force && (await exists(outputPaths(p).webp))) {
      console.log(`${p}: exists, skipped (add --force to replace it)`);
      continue;
    }
    try {
      hashes[p] = await generatePose(p, sheet, { codex, findGeneratedImage, encodeWebpUnderCap, sharp }, { ref: args.ref });
    } catch (e) {
      failed += 1;
      console.error(`${p}: failed, nothing written: ${e instanceof Error ? e.message : e}`);
      if (p === "base" && args.poses.length > 1) {
        console.error("base failed; the other poses need it as the reference, stopping");
        break;
      }
    }
  }
  await writeManifest(hashes);
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => {
    console.error(e);
    process.exit(1);
  });
}
