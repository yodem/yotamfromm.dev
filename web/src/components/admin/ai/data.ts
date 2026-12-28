// G24: what the admin "AI" section reads from disk, server side only. Run folders (content-runs/<slug>/) live on the
// dev server, where the content job is run by hand, and in a local checkout; on Vercel they are absent and the pages say so. Every
// read is capped and every path is built from a checked slug or a fixed name (no path from the request reaches fs).
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { contentDir } from "@/lib/content";
import { SLUG_RE } from "@/lib/pipeline-runs/stages";
import type { GatheredSource, SourcesFile } from "@/lib/research/types";

const TEXT_CAP = 40_000;

/** The repo root: Next runs from web/. REPO_ROOT overrides it (tests). */
export const repoRoot = (): string => process.env.REPO_ROOT || path.resolve(process.cwd(), "..");
export const runsRoot = (): string => process.env.CONTENT_RUNS_DIR || path.join(repoRoot(), "content-runs");

async function text(file: string, cap = TEXT_CAP): Promise<string | null> {
  try {
    const s = await readFile(file, "utf8");
    return s.length > cap ? `${s.slice(0, cap)}\n…` : s;
  } catch {
    return null;
  }
}

export interface RunFile {
  name: string;
  size: number;
  modified: string;
}

export interface RunFolder {
  files: RunFile[];
  names: Set<string>;
  sources: GatheredSource[] | null;
  adapters: SourcesFile["adapters"] | null;
  gatheredAt: string | null;
  /** Readable logs the job and the steps leave: the checks verdict, the publish check, open questions. */
  logs: { name: string; text: string }[];
}

const LOG_FILES = ["weekly-checks.json", "publish-check.txt", "open-questions.md", "stage-2-checks.json"];

/** The run folder, or null when there is none here (Vercel, or a run that never started). */
export async function readRunFolder(slug: string): Promise<RunFolder | null> {
  if (!SLUG_RE.test(slug) || slug.length > 120) return null;
  const dir = path.join(runsRoot(), slug);
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return null;
  }
  const files: RunFile[] = [];
  for (const name of entries.sort().slice(0, 80)) {
    try {
      const st = await stat(path.join(dir, name));
      if (st.isFile()) files.push({ name, size: st.size, modified: st.mtime.toISOString() });
    } catch {
      // vanished between readdir and stat
    }
  }
  const names = new Set(files.map((f) => f.name));
  let sources: GatheredSource[] | null = null;
  let adapters: SourcesFile["adapters"] | null = null;
  let gatheredAt: string | null = null;
  if (names.has("sources.json")) {
    try {
      const j = JSON.parse((await readFile(path.join(dir, "sources.json"), "utf8")) || "{}") as Partial<SourcesFile>;
      sources = Array.isArray(j.sources) ? j.sources.slice(0, 60) : [];
      adapters = j.adapters ?? null;
      gatheredAt = typeof j.gatheredAt === "string" ? j.gatheredAt : null;
    } catch {
      sources = null;
    }
  }
  const logs: { name: string; text: string }[] = [];
  for (const name of LOG_FILES) {
    if (!names.has(name)) continue;
    const t = await text(path.join(dir, name), 20_000);
    if (t?.trim()) logs.push({ name, text: t });
  }
  return { files, names, sources, adapters, gatheredAt, logs };
}

export interface VoiceProfile {
  mode: "developer" | "together" | "philosopher";
  text: string | null;
}

/** voice/<mode>.md, read only. */
export async function readVoiceProfiles(): Promise<VoiceProfile[]> {
  const modes = ["developer", "together", "philosopher"] as const;
  return Promise.all(modes.map(async (mode) => ({ mode, text: await text(path.join(repoRoot(), "voice", `${mode}.md`)) })));
}

export const CHARACTER_POSES = ["base", "together", "developer", "philosopher", "hint-developer", "hint-philosopher", "hint-together"] as const;

export interface StyleSheets {
  imageStyle: string | null;
  character: string | null;
  /** The character poses that exist in public/ (shared names, r6). */
  poses: { pose: (typeof CHARACTER_POSES)[number]; src: string }[];
}

export async function readStyleSheets(): Promise<StyleSheets> {
  const [imageStyle, character] = await Promise.all([
    text(path.join(repoRoot(), "content", "image-style.md")),
    text(path.join(repoRoot(), "content", "character.md")),
  ]);
  const publicDir = process.env.PUBLIC_DIR || path.join(process.cwd(), "public");
  const poses: StyleSheets["poses"] = [];
  for (const pose of CHARACTER_POSES) {
    try {
      const st = await stat(path.join(publicDir, "media", "character", `${pose}.webp`));
      if (st.isFile()) poses.push({ pose, src: `/media/character/${pose}.webp` });
    } catch {
      // not generated yet
    }
  }
  return { imageStyle, character, poses };
}

/** Whether the item a stage-2 run wrote is live (status: published): the "publish approval" step is done. */
export async function isItemPublished(draftPath: string | null): Promise<boolean> {
  if (!draftPath) return false;
  const m = /^web\/content\/items\/(developer|together|philosopher)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/.exec(draftPath);
  if (!m) return false;
  const t = await text(path.join(contentDir(), "items", m[1], `${m[2]}.md`), 4_000);
  return t !== null && /^status: published$/m.test(t);
}

/** The editor link for a stage-2 item (where his approval publishes it). */
export function editorHref(draftPath: string | null): string | null {
  const m = /^web\/content\/items\/(developer|together|philosopher)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/.exec(draftPath ?? "");
  return m ? `/admin/content/item/?mode=${m[1]}&slug=${m[2]}` : null;
}
