// The Media Library (G23): browse and search every image the site can use as a cover, upload a new one, and
// regenerate an item's cover through the local image pipeline (web/scripts/images/regenerate.mjs).
// Three kinds of file:
//   - published: public/media/<slug>/cover.webp (an item's cover, already public);
//   - staged: web/scripts/images/proposed/<slug>/cover.webp, a generated cover waiting for its item to be published
//     (Phase 4's staging rule: never copied to public/ here; syncCover promotes it on publish). Shown in the admin
//     only, through the guarded /api/admin/media/file/ route, with its prompt (prompts are never shown on the site);
//   - library: any other image under public/media (uploads go to public/media/library/<name>.webp).
// Writes: uploads only, into public/media/library/. Regeneration is the pipeline's own script. Server-only.
import { createHash } from "node:crypto";
import { execFile, type ExecFileException } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { contentDir } from "@/lib/content";
import { getContentStore, MEDIA_PREFIX, type ContentStore } from "@/lib/content-store";
import { coverDirs, listItems } from "@/lib/editor";
import type { Item, Mode } from "@/lib/schema";
import { normalize } from "@/lib/search/normalize";
import { SLUG_RE } from "./fields";
import { slugify } from "./slug";

export type MediaKind = "published" | "staged" | "library";

export interface MediaEntry {
  id: string;
  kind: MediaKind;
  /** The value an item's image.src takes for this file. */
  src: string;
  /** Where the admin shows it from (a staged cover goes through the guarded route). */
  thumb: string;
  /** The item slug a cover belongs to (published and staged covers). */
  slug?: string;
  bytes: number;
  mtimeMs: number;
  prompt?: string;
  alt?: string;
  provider?: "codex" | "gemini" | "placeholder" | "manual";
  usedBy: { mode: Mode; slug: string; title: string }[];
}

export interface MediaDirs {
  publicMediaDir: string;
  stagingDir: string;
  proposedJson: string;
}

export const mediaDirs = (): MediaDirs => {
  const d = coverDirs();
  return { publicMediaDir: d.publicMediaDir, stagingDir: d.stagingDir, proposedJson: path.join(contentDir(), "images.proposed.json") };
};

const IMAGE_EXT = /\.(?:webp|png|jpe?g)$/i;
const SEGMENT = /^[a-z0-9][a-z0-9-]*$/;

type Proposed = Record<string, { alt?: string; prompt?: string; provider?: MediaEntry["provider"] }>;

function readProposed(file: string): Proposed {
  try {
    const v: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
    return v && typeof v === "object" ? (v as Proposed) : {};
  } catch {
    return {};
  }
}

const readText = (file: string): string | undefined => {
  try {
    return fs.readFileSync(file, "utf8").trim() || undefined;
  } catch {
    return undefined;
  }
};

const isDir = (p: string) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};

/** Image files under public/media, two levels deep, with names safe to put in a URL. */
function publicFiles(root: string): { rel: string; stat: fs.Stats }[] {
  const out: { rel: string; stat: fs.Stats }[] = [];
  const walk = (dir: string, rel: string[], depth: number) => {
    let names: string[] = [];
    try {
      names = fs.readdirSync(dir);
    } catch {
      return;
    }
    for (const n of names) {
      const p = path.join(dir, n);
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory() && depth < 2 && SEGMENT.test(n)) walk(p, [...rel, n], depth + 1);
      else if (st.isFile() && IMAGE_EXT.test(n) && SEGMENT.test(n.replace(IMAGE_EXT, ""))) out.push({ rel: [...rel, n].join("/"), stat: st });
    }
  };
  walk(root, [], 0);
  return out;
}

/** Every image, newest first. Prompts come from the staged cover.prompt.txt, images.proposed.json or the item. */
export function listMedia(dirs: MediaDirs = mediaDirs(), items: readonly Item[] = safeItems()): MediaEntry[] {
  const proposed = readProposed(dirs.proposedJson);
  const usedBy = (src: string) => items.filter((i) => i.image?.src === src).map((i) => ({ mode: i.mode, slug: i.slug, title: i.title }));
  const itemImage = (src: string) => items.find((i) => i.image?.src === src)?.image;
  const bySrc = new Map<string, MediaEntry>();

  for (const f of publicFiles(dirs.publicMediaDir)) {
    const src = `/media/${f.rel}`;
    const m = /^([a-z0-9][a-z0-9-]*)\/cover\.webp$/.exec(f.rel);
    const slug = m?.[1];
    const img = itemImage(src);
    const staged = slug ? readText(path.join(dirs.stagingDir, slug, "cover.prompt.txt")) : undefined;
    bySrc.set(src, {
      id: `public:${f.rel}`,
      kind: slug ? "published" : "library",
      src,
      thumb: src,
      slug,
      bytes: f.stat.size,
      mtimeMs: f.stat.mtimeMs,
      prompt: staged ?? (slug ? proposed[slug]?.prompt : undefined) ?? (img?.prompt || undefined),
      alt: img?.alt ?? (slug ? proposed[slug]?.alt : undefined),
      provider: img?.provider ?? (slug ? proposed[slug]?.provider : undefined),
      usedBy: usedBy(src),
    });
  }

  let slugs: string[] = [];
  try {
    slugs = fs.readdirSync(dirs.stagingDir).filter((n) => SLUG_RE.test(n) && isDir(path.join(dirs.stagingDir, n)));
  } catch {
    slugs = [];
  }
  for (const slug of slugs) {
    const file = path.join(dirs.stagingDir, slug, "cover.webp");
    let st: fs.Stats;
    try {
      st = fs.statSync(file);
    } catch {
      continue;
    }
    const src = `/media/${slug}/cover.webp`;
    if (bySrc.has(src)) continue; // published: its prompt is already attached
    const img = itemImage(src);
    bySrc.set(src, {
      id: `staged:${slug}`,
      kind: "staged",
      src,
      thumb: stagedThumb(slug, st.mtimeMs),
      slug,
      bytes: st.size,
      mtimeMs: st.mtimeMs,
      prompt: readText(path.join(dirs.stagingDir, slug, "cover.prompt.txt")) ?? proposed[slug]?.prompt ?? (img?.prompt || undefined),
      alt: img?.alt ?? proposed[slug]?.alt,
      provider: img?.provider ?? proposed[slug]?.provider,
      usedBy: usedBy(src),
    });
  }
  return [...bySrc.values()].sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function safeItems(): Item[] {
  try {
    return listItems();
  } catch {
    return [];
  }
}

export const stagedThumb = (slug: string, v?: number): string =>
  `/api/admin/media/file/?slug=${encodeURIComponent(slug)}${v ? `&v=${Math.round(v)}` : ""}`;

/** Search and filter (Hebrew-normalised, over the slug, file, alt, prompt and the titles that use it). */
export function filterMedia(list: readonly MediaEntry[], q: string, kind?: string): MediaEntry[] {
  const needle = normalize(q);
  return list.filter((m) => {
    if (kind && kind !== "all" && m.kind !== kind) return false;
    if (!needle) return true;
    const hay = normalize([m.src, m.slug ?? "", m.alt ?? "", m.prompt ?? "", ...m.usedBy.map((u) => u.title)].join(" "));
    return hay.includes(needle);
  });
}

/** The staged cover file for a slug, or undefined (bad slug, missing file, or a path that leaves the staging dir). */
export function stagedFile(slug: string, dirs: MediaDirs = mediaDirs()): string | undefined {
  if (!SLUG_RE.test(slug)) return undefined;
  const root = path.resolve(dirs.stagingDir);
  const file = path.resolve(root, slug, "cover.webp");
  if (!file.startsWith(root + path.sep)) return undefined;
  try {
    const st = fs.lstatSync(file);
    return st.isFile() ? file : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Upload

export const UPLOAD_MAX_BYTES = 8 * 1024 * 1024;

/** The real format from the first bytes (the browser's type and the file name are not trusted). SVG is never accepted. */
export function sniffImage(b: Uint8Array): "png" | "jpeg" | "webp" | undefined {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return undefined;
}

export type UploadError = "empty" | "size" | "type" | "name" | "encode";
export type UploadResult = { ok: true; entry: MediaEntry } | { ok: false; error: UploadError };

export interface UploadDeps {
  /** Re-encode to WebP under the cover cap (crops to 16:9 and drops EXIF/GPS: sharp writes no metadata by default). */
  encode: (input: Buffer) => Promise<Buffer>;
}

export const defaultUploadDeps = (): UploadDeps => ({
  encode: async (input) => {
    const [{ encodeWebpUnderCap }, { ASPECT, SIZE_CAP_BYTES }] = await Promise.all([import("@/lib/images/encode"), import("@/lib/images/palette")]);
    return (await encodeWebpUnderCap(input, { ...ASPECT, capBytes: SIZE_CAP_BYTES })).buffer;
  },
});

/** The library file name: the admin's name (or the original's), slugified, plus a content hash. Never the raw name. */
export function uploadName(given: string, original: string, bytes: Uint8Array): string | undefined {
  const base = slugify(given.trim() || original.replace(/\.[^.]*$/, "")).slice(0, 48).replace(/-+$/g, "") || "image";
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
  const name = `${base}-${hash}`;
  return SEGMENT.test(name) ? name : undefined;
}

export async function saveUpload(
  file: { bytes: Uint8Array; name: string; given: string },
  deps: UploadDeps = defaultUploadDeps(),
  dirs: MediaDirs = mediaDirs(),
  store: ContentStore = getContentStore({ media: dirs.publicMediaDir }),
): Promise<UploadResult> {
  if (!file.bytes.length) return { ok: false, error: "empty" };
  if (file.bytes.length > UPLOAD_MAX_BYTES) return { ok: false, error: "size" };
  if (!sniffImage(file.bytes)) return { ok: false, error: "type" };
  const name = uploadName(file.given, file.name, file.bytes);
  if (!name) return { ok: false, error: "name" };
  const target = `${MEDIA_PREFIX}library/${name}.webp`;
  let out: Buffer;
  try {
    out = await deps.encode(Buffer.from(file.bytes));
  } catch {
    return { ok: false, error: "encode" };
  }
  await store.commit([{ path: target, content: out }], `content(admin): upload media/library/${name}.webp`);
  const src = `/media/library/${name}.webp`;
  return { ok: true, entry: { id: `public:library/${name}.webp`, kind: "library", src, thumb: src, bytes: out.length, mtimeMs: Date.now(), provider: "manual", usedBy: [] } };
}

// ---------------------------------------------------------------------------------------------------------------
// Regenerate a cover through the local pipeline

export type RegenerateError = "unavailable" | "noBrief" | "busy" | "failed" | "invalid";
export type RegenerateResult = { ok: true; entry: MediaEntry | undefined } | { ok: false; error: RegenerateError };

export interface RegenerateDeps {
  /** Is the configured image provider usable on this machine (Codex installed with image generation, etc.)? */
  providerAvailable: () => Promise<boolean>;
  hasBrief: (slug: string) => boolean;
  run: (args: string[], env: Record<string, string>) => Promise<{ code: number }>;
  env: Record<string, string | undefined>;
}

const webRoot = () => process.cwd();

/** The env the pipeline's child process gets: an allowlist, never process.env as a whole. */
export function regenerateEnv(env: Record<string, string | undefined>): Record<string, string> {
  const keep = ["PATH", "HOME", "USER", "LANG", "TMPDIR", "IMAGE_PROVIDER", "CODEX_BIN", "CODEX_IMAGE_TIMEOUT_MS"];
  const out: Record<string, string> = {};
  for (const k of keep) if (env[k]) out[k] = env[k] as string;
  return out;
}

export const defaultRegenerateDeps = (): RegenerateDeps => ({
  env: process.env,
  hasBrief: (slug) => {
    try {
      const b = JSON.parse(fs.readFileSync(path.join(webRoot(), "scripts", "images", "briefs.json"), "utf8")) as { items?: Record<string, unknown> };
      return Boolean(b.items && Object.hasOwn(b.items, slug));
    } catch {
      return false;
    }
  },
  providerAvailable: async () => {
    const provider = process.env.IMAGE_PROVIDER || "codex";
    if (provider === "placeholder") return true;
    if (provider !== "codex") return false; // Gemini is off for covers (interface-v3)
    const { codexAvailable, nodeCodexDeps } = await import("@/lib/images/codex");
    return (await codexAvailable(nodeCodexDeps(process.env, os.tmpdir()))).ok;
  },
  run: (args, env) =>
    new Promise((resolve) => {
      execFile(
        process.execPath,
        [path.join(webRoot(), "scripts", "images", "regenerate.mjs"), ...args],
        { cwd: webRoot(), env: env as NodeJS.ProcessEnv, timeout: 15 * 60 * 1000, maxBuffer: 4 * 1024 * 1024, windowsHide: true, encoding: "utf8" },
        (err: ExecFileException | null) => resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0 }),
      );
    }),
});

// One generation at a time in this server process (Codex is slow and one machine runs one editor).
let running = false;

export async function regenerateCover(mode: Mode, slug: string, deps: RegenerateDeps = defaultRegenerateDeps(), dirs: MediaDirs = mediaDirs()): Promise<RegenerateResult> {
  if (!SLUG_RE.test(slug) || !["developer", "together", "philosopher"].includes(mode)) return { ok: false, error: "invalid" };
  if (!deps.hasBrief(slug)) return { ok: false, error: "noBrief" };
  if (running) return { ok: false, error: "busy" };
  running = true;
  try {
    if (!(await deps.providerAvailable())) return { ok: false, error: "unavailable" };
    const { code } = await deps.run([mode, slug], regenerateEnv(deps.env));
    if (code !== 0) return { ok: false, error: "failed" };
    return { ok: true, entry: listMedia(dirs).find((m) => m.slug === slug) };
  } finally {
    running = false;
  }
}
