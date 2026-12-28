#!/usr/bin/env node
// Regenerate an item's cover image (Phase 4 image pipeline). Node >= 22.18 (type stripping loads the .ts modules).
//   node web/scripts/images/regenerate.mjs <mode> <slug>     one item, under that mode's palette variant
//   node web/scripts/images/regenerate.mjs all [--force]     every brief in briefs.json (keeps Codex images unless --force)
//   node web/scripts/images/regenerate.mjs promote <mode> <slug>   copy a PUBLISHED item's staged cover to public/media
// Provider: IMAGE_PROVIDER=codex|gemini|placeholder (default codex). Codex unavailable or failing → placeholder, with
// the reason printed. Stages web/scripts/images/proposed/<slug>/cover.webp (≤ 200 KB) and cover.prompt.txt, never
// under public/ (public/ is served and exported as is, so a proposed cover or prompt there leaks a draft), and records the
// image fields in web/content/images.proposed.json. It never edits content/items/** (Phase 2 owns those files).
// exit 0: done   exit 1: generation failed   exit 2: usage or input error
import { mkdir, mkdtemp, readFile, rm, writeFile, access, copyFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { MODES } from "../../src/lib/schema.ts";
import { buildImagePrompt } from "../../src/lib/images/prompt.ts";
import { ASPECT, SIZE_CAP_BYTES, parsePalettes } from "../../src/lib/images/palette.ts";
import { placeholderSvg } from "../../src/lib/images/placeholder.ts";
import { encodeWebpUnderCap } from "../../src/lib/images/encode.ts";
import { resolveImageProvider, selectImageProvider } from "../../src/lib/images/providers.ts";
import { codexAvailable, generateWithCodex, nodeCodexDeps } from "../../src/lib/images/codex.ts";
import { geminiImageAdapter } from "../../src/lib/images/gemini.ts";
import { generateCover, promoteCover, PROPOSED_DIR } from "../../src/lib/images/generate.ts";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REPO = path.resolve(WEB, "..");
const STYLE = path.join(REPO, "content/image-style.md");
const BRIEFS = path.join(WEB, "scripts/images/briefs.json");
const PROPOSED = path.join(WEB, "content/images.proposed.json");
const STAGING = path.join(REPO, PROPOSED_DIR);
const PUBLIC_MEDIA = path.join(WEB, "public/media");
const exists = (p) => access(p).then(() => true, () => false);

const MODE_HE = { developer: "מפתח", together: "יחד", philosopher: "פילוסוף" };
const placeholderAlt = (mode) => `תמונת מקום מופשטת בצבעי ${MODE_HE[mode]}: עיגול, מלבן וחוט תפור, עד שתיווצר התמונה של הפריט`;

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error("usage: node web/scripts/images/regenerate.mjs <developer|together|philosopher> <slug>\n       node web/scripts/images/regenerate.mjs all [--force]\n       node web/scripts/images/regenerate.mjs promote <mode> <slug>");
  process.exit(2);
}

/** The item as the brief describes it; a v3 item file (content/items/<mode>/<slug>.md) supplies the title if present. */
async function loadItem(mode, slug, briefs) {
  const brief = briefs.items[slug];
  if (!brief) usage(`no brief for "${slug}" in web/scripts/images/briefs.json (add title, centralIdea, concreteImage, why, anchor, alt)`);
  const v3 = path.join(WEB, "content/items", mode, `${slug}.md`);
  let title = brief.title;
  if (await exists(v3)) title = matter(await readFile(v3, "utf8")).data.title || title;
  return { slug, mode, title, centralIdea: brief.centralIdea, concreteImage: brief.concreteImage, why: brief.why, alt: brief.alt, placeholderAlt: placeholderAlt(mode) };
}

async function main() {
  const [a, b, ...rest] = process.argv.slice(2);
  if (!a) usage();
  if (a === "promote") {
    const [mode, slug] = [b, rest[0]];
    if (!MODES.includes(mode) || !slug) usage("promote needs <mode> <slug>");
    const file = path.join(WEB, "content/items", mode, `${slug}.md`);
    if (!(await exists(file))) usage(`no item at ${path.relative(REPO, file)}`);
    const status = matter(await readFile(file, "utf8")).data.status;
    try {
      const to = await promoteCover({ slug, status: String(status) }, {
        stagingDir: STAGING,
        publicMediaDir: PUBLIC_MEDIA,
        mkdir: (d) => mkdir(d, { recursive: true }).then(() => {}),
        copyFile: (f, t) => copyFile(f, t),
      });
      console.log(`promoted ${path.relative(REPO, to)}`);
      process.exit(0);
    } catch (e) {
      console.error(e.message);
      process.exit(1);
    }
  }
  const briefs = JSON.parse(await readFile(BRIEFS, "utf8"));
  const style = await readFile(STYLE, "utf8");
  const palettes = parsePalettes(JSON.parse(await readFile(path.join(WEB, "scripts/images/palettes.json"), "utf8")));
  const proposed = (await exists(PROPOSED)) ? JSON.parse(await readFile(PROPOSED, "utf8")) : {};

  let jobs;
  if (a === "all") {
    const force = [b, ...rest].includes("--force");
    jobs = Object.entries(briefs.items)
      .filter(([slug]) => force || proposed[slug]?.provider !== "codex")
      .map(([slug, br]) => [br.mode, slug]);
  } else {
    if (!MODES.includes(a)) usage(`unknown mode "${a}" (use ${MODES.join(", ")})`);
    if (!b) usage("missing slug");
    jobs = [[a, b]];
  }

  const env = process.env;
  try {
    selectImageProvider(env);
  } catch (e) {
    usage(e.message);
  }
  const workdir = await mkdtemp(path.join(os.tmpdir(), "codex-image-"));
  const codexDeps = nodeCodexDeps(env, workdir);
  const avail = selectImageProvider(env) === "codex" ? await codexAvailable(codexDeps) : { ok: true };
  const choice = resolveImageProvider(env, { codexAvailable: avail.ok, codexReason: avail.ok ? undefined : avail.reason });
  if (choice.fallbackReason) console.error(`note: ${choice.fallbackReason}; using the placeholder`);
  const gemini = geminiImageAdapter(env);

  const deps = {
    stagingDir: STAGING,
    buildPrompt: buildImagePrompt,
    palettes,
    aspect: ASPECT,
    capBytes: SIZE_CAP_BYTES,
    codex: (prompt) => generateWithCodex(prompt, codexDeps),
    gemini: (prompt) => gemini.generate(prompt),
    placeholderSvg,
    encode: encodeWebpUnderCap,
    mkdir: (d) => mkdir(d, { recursive: true }).then(() => {}),
    writeFile: (f, d) => writeFile(f, d),
  };

  let failed = 0;
  for (const [mode, slug] of jobs) {
    try {
      const item = await loadItem(mode, slug, briefs);
      const r = await generateCover(item, style, choice, deps);
      proposed[slug] = r.image;
      console.log(JSON.stringify({ slug, mode, provider: r.image.provider, bytes: r.bytes, quality: r.quality, fallbackReason: r.fallbackReason }));
    } catch (e) {
      failed++;
      console.error(`${slug}: ${e.message}`);
    }
  }
  await rm(workdir, { recursive: true, force: true });
  const sorted = Object.fromEntries(Object.keys(proposed).sort().map((k) => [k, proposed[k]]));
  await writeFile(PROPOSED, `${JSON.stringify(sorted, null, 2)}\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
