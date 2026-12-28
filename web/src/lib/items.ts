// Build-time loader for v3 content items (content/items/<mode>/<slug>.md). Synchronous on purpose, like
// content.ts: it runs only while Next prerenders or tests run. Drafts never leave this module unless asked for.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { contentDir } from "./content";
import { ContentItem, MODES, TagRegistry, slugOf, type Item, type ItemType, type Mode } from "./schema";

export interface ItemQuery {
  mode?: Mode;
  type?: ItemType;
  includeDrafts?: boolean;
}

/**
 * The per-mode tag registry (content/tags.json). It is REQUIRED: a missing or unreadable file throws, so a save can
 * never succeed against no registry and then break the next build. Only tests may opt out, explicitly, with
 * ALLOW_MISSING_TAG_REGISTRY=1 (ignored in production), and only a MISSING file is excused (a corrupt one still throws).
 */
export const ALLOW_MISSING_TAG_REGISTRY = "ALLOW_MISSING_TAG_REGISTRY";
function readTagRegistry(): TagRegistry | null {
  const file = path.join(contentDir(), "tags.json");
  if (!fs.existsSync(file)) {
    if (process.env[ALLOW_MISSING_TAG_REGISTRY] === "1" && process.env.NODE_ENV !== "production") return null;
    throw new Error(`content/tags.json is missing (${file}); the tag registry is required (tests only: ${ALLOW_MISSING_TAG_REGISTRY}=1)`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`content/tags.json: unreadable (${(e as Error).message})`);
  }
  const parsed = TagRegistry.safeParse(raw);
  if (!parsed.success) throw new Error(`content/tags.json: ${parsed.error.message}`);
  return parsed.data;
}

/**
 * The registered tags of one mode, or null only when a test opted out of the registry. Writers use this
 * before saving and the editor uses it to suggest tags: the same list readMode enforces on every read.
 */
export function registeredTags(mode: Mode): string[] | null {
  const registry = readTagRegistry();
  return registry ? [...registry[mode]] : null;
}

/** The tags among `tags` that the mode's registry does not list (none when there is no registry). */
export function unregisteredTags(mode: Mode, tags: readonly string[]): string[] {
  const allowed = registeredTags(mode);
  return allowed ? [...new Set(tags.filter((t) => !allowed.includes(t)))] : [];
}

function readMode(mode: Mode): Item[] {
  const dir = path.join(contentDir(), "items", mode);
  if (!fs.existsSync(dir)) return [];
  const registry = readTagRegistry();
  const allowed = registry ? new Set(registry[mode]) : null;
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const file = path.join(dir, f);
      const { data, content } = matter(fs.readFileSync(file, "utf8"));
      const parsed = ContentItem.safeParse(data);
      if (!parsed.success) throw new Error(`${path.relative(contentDir(), file)}: ${parsed.error.message}`);
      if (parsed.data.mode !== mode) throw new Error(`${f}: mode ${parsed.data.mode} filed under items/${mode}`);
      const unknown = allowed ? parsed.data.tags.filter((t) => !allowed.has(t)) : [];
      if (unknown.length) throw new Error(`${path.relative(contentDir(), file)}: tag ${unknown.map((t) => JSON.stringify(t)).join(", ")} is not in content/tags.json for ${mode}`);
      return { ...parsed.data, slug: slugOf(f), body: content };
    });
}

/** Every item matching the query, newest first. Drafts only with includeDrafts. */
export function getItems(q: ItemQuery = {}): Item[] {
  return (q.mode ? [q.mode] : [...MODES])
    .flatMap(readMode)
    .filter((i) => (q.includeDrafts || i.status === "published") && (!q.type || i.type === q.type))
    // Same date: a later part of a series first (the newest part leads), then by slug.
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || (b.series?.order ?? 0) - (a.series?.order ?? 0) || a.slug.localeCompare(b.slug));
}

/** Published items only: the one entry point for pages, RSS, sitemap, search and the digest. */
export const getPublished = (q: Omit<ItemQuery, "includeDrafts"> = {}): Item[] => getItems({ ...q, includeDrafts: false }).filter((i) => !i.hidden);

/** One item by slug. Hidden items stay out (comments, views) unless a caller asks for them explicitly. */
export function getItem(mode: Mode, slug: string, opts: { includeDrafts?: boolean; includeHidden?: boolean } = {}): Item | undefined {
  return getItems({ mode, includeDrafts: opts.includeDrafts }).find((i) => i.slug === slug && (opts.includeHidden || !i.hidden));
}
