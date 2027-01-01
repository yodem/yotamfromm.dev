// Content editor, the fallback for Keystatic (Phase 3 report: Keystatic hard-codes its UI at /keystatic
// and its API at /api/keystatic, so it cannot live at /admin/content). Writes Markdown files with frontmatter through
// the ContentStore. Active with the test stub, `next dev` (local files), or on Vercel once the GitHub store is
// configured (githubStoreConfig: each admin action becomes one commit; Vercel's own filesystem is read-only).
// v3 content items only (content/items/<mode>/<slug>.md, the ContentItem schema); v1's post editor is retired.
// Publishing an item also promotes its staged cover (Phase 4) to public/media.
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { isStubEnabled } from "./config";
import { ContentStoreError, fileVersion, getContentStore, githubStoreConfig, itemPath, MEDIA_PREFIX, STAGING_PREFIX, type Change, type ContentStore } from "./content-store";
import { promoteCover, PROPOSED_DIR } from "./images/generate";
import { getItems, unregisteredTags } from "./items";
import { ContentItem, MODES, TYPES, type Item, type Mode } from "./schema";

export const isEditorEnabled = (): boolean =>
  isStubEnabled() || (process.env.NODE_ENV === "development" && !process.env.VERCEL) || githubStoreConfig() !== null;

// "new" is reserved: /admin/content/<collection>/new/ is the create page, so an entry slugged "new" could not be opened.
const SLUG = /^(?!new$)[a-z0-9][a-z0-9-]{0,80}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------------------------------------------------------
// v3 content items

const SERIES_SLUG = /^(?:[a-z0-9][a-z0-9-]{0,80})?$/;

/** The edit form's fields (a strict allowlist). Everything else in a file's frontmatter is kept as it is. */
export const itemForm = z
  .object({
    intent: z.enum(["create", "edit"]),
    mode: z.enum(MODES),
    slug: z.string().regex(SLUG),
    type: z.enum(TYPES),
    title: z.string().trim().min(1).max(200),
    summary: z.string().trim().max(500),
    category: z.string().trim().min(1).max(80),
    seriesSlug: z.string().trim().regex(SERIES_SLUG),
    seriesOrder: z.string().trim().regex(/^\d{0,4}$/),
    tags: z.string().max(300),
    status: z.enum(["draft", "published"]),
    publishedAt: z.string().regex(DAY),
    comments: z.boolean(),
    abstract: z.string().trim().max(3000),
    body: z.string().max(200_000),
  })
  .strict();
export type ItemForm = z.infer<typeof itemForm>;

/** Every item, drafts included, newest first (throws on a malformed file, like getItems). */
export const listItems = (): Item[] => getItems({ includeDrafts: true });

export function readItem(mode: Mode, slug: string): Item | undefined {
  if (!SLUG.test(slug) || !(MODES as readonly string[]).includes(mode)) return undefined;
  return listItems().find((i) => i.mode === mode && i.slug === slug);
}

/**
 * One item read through a ContentStore (the branch head on the GitHub store, not the deployed files): what an edit or
 * a save must start from. Missing → undefined; a malformed file throws, like getItems.
 */
export async function readItemFrom(store: ContentStore, mode: Mode, slug: string): Promise<Item | undefined> {
  if (!SLUG.test(slug) || !(MODES as readonly string[]).includes(mode)) return undefined;
  const text = await store.read(itemPath(mode, slug), "utf8");
  if (text === null) return undefined;
  const { data, content } = matter(text, {}); // options: bypass gray-matter's cache
  const parsed = ContentItem.safeParse(data);
  if (!parsed.success) throw new Error(`items/${mode}/${slug}.md: ${parsed.error.message}`);
  if (parsed.data.mode !== mode) throw new Error(`${slug}.md: mode ${parsed.data.mode} filed under items/${mode}`);
  return { ...parsed.data, slug, body: content };
}

/** A new item's creation day: today, or the publication date given when that is earlier. */
function createdOnCreate(publishedAt: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return publishedAt < today ? publishedAt : today;
}

/** `tags` is set when the save was refused for tags the mode's registry (content/tags.json) does not list. */
export type SaveItemResult = { ok: true } | { ok: false; error: "exists" | "missing" | "invalid"; tags?: string[] };

/**
 * Create or edit one item. The new frontmatter is the old one (source, sample, image, anything a later phase adds)
 * with the form's fields on top, and it must pass ContentItem before anything is written: getItems throws on a
 * malformed item, so one bad save would break every page. The write goes through the ContentStore (atomic on the local one).
 */
export async function saveItem(f: ItemForm, store: ContentStore = getContentStore()): Promise<SaveItemResult> {
  const file = itemPath(f.mode, f.slug);
  const exists = await store.exists(file);
  if (f.intent === "create" && exists) return { ok: false, error: "exists" };
  if (f.intent === "edit" && !exists) return { ok: false, error: "missing" };
  const old: Record<string, unknown> = exists ? matter((await store.read(file, "utf8")) ?? "").data : {};
  const data: Record<string, unknown> = {
    ...old,
    mode: f.mode,
    type: f.type,
    title: f.title,
    summary: f.summary,
    category: f.category,
    tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
    // r12: an edit keeps the item's language; a new item takes its mode's (the developer section is English)
    lang: old.lang === "en" || old.lang === "he" ? old.lang : f.mode === "developer" ? "en" : "he",
    status: f.status,
    publishedAt: f.publishedAt,
    updatedAt: new Date().toISOString().slice(0, 10),
    comments: f.comments,
    // Set once: a new item the earlier of today and its publication date (an old text added today was not made today);
    // an edit keeps it, else pins the old publication date, so a new date never moves a piece.
    createdAt: exists ? (old.createdAt ?? old.publishedAt) : createdOnCreate(f.publishedAt),
  };
  if (f.seriesSlug) data.series = { slug: f.seriesSlug, order: Number(f.seriesOrder) };
  else delete data.series;
  if (f.abstract) data.abstract = f.abstract;
  else delete data.abstract;
  if (!exists) data.source = { kind: "manual", ref: "admin" };
  if (!ContentItem.safeParse(data).success) return { ok: false, error: "invalid" };
  // The same per-mode registry getItems enforces on every read: an unknown or wrong-mode tag saved here would make
  // every later read (even of drafts) throw and break the build.
  const unknown = unregisteredTags(f.mode, data.tags as string[]);
  if (unknown.length) return { ok: false, error: "invalid", tags: unknown };
  try {
    await store.commit(
      // A create is exclusive: two creates of one slug cannot both see "missing" and the second replace the first.
      [{ path: file, content: matter.stringify(f.body.replace(/\r\n?/g, "\n").trim() + "\n", data), exclusive: !exists }],
      `content(admin): ${f.intent} ${f.mode}/${f.slug}`,
    );
  } catch (e) {
    if (e instanceof ContentStoreError && e.code === "exists") return { ok: false, error: "exists" };
    throw e;
  }
  return { ok: true };
}

/** The version of an item's file in this store (see fileVersion): what an edit form carries and a save checks. */
export const itemVersion = (store: ContentStore, mode: string, slug: string): Promise<string> => fileVersion(store, itemPath(mode, slug));

// ---------------------------------------------------------------------------------------------------------------
// Covers on publish (Phase 4's rule: a cover reaches public/media only when its item is published)

export interface CoverDirs {
  /** web/scripts/images/proposed (never under public/). */
  stagingDir: string;
  /** web/public/media. */
  publicMediaDir: string;
}

export const coverDirs = (): CoverDirs => ({
  stagingDir: process.env.COVER_STAGING_DIR || path.join(process.cwd(), path.relative("web", PROPOSED_DIR)),
  publicMediaDir: process.env.COVER_PUBLIC_DIR || path.join(process.cwd(), "public", "media"),
});

export type CoverSync = "promoted" | "withdrawn" | "none";

/**
 * Keep public/media in step with the item's status after a save. Published + a staged cover → the WebP is copied to
 * public/media/<slug>/cover.webp (promoteCover; the prompt stays staged). Back to draft → the public copy is always
 * removed; if it is the only copy, it is first moved back into staging, so nothing is lost and nothing stays public.
 */
export async function syncCover(
  item: { slug: string; status: string },
  dirs: CoverDirs = coverDirs(),
  store: ContentStore = getContentStore({ media: dirs.publicMediaDir, staging: dirs.stagingDir }),
): Promise<CoverSync> {
  if (!SLUG.test(item.slug)) return "none";
  const staged = `${STAGING_PREFIX}${item.slug}/cover.webp`;
  const published = `${MEDIA_PREFIX}${item.slug}/cover.webp`;
  if (item.status === "published") {
    if (!(await store.exists(staged))) return "none";
    await promoteCover(item, {
      stagingDir: STAGING_PREFIX,
      publicMediaDir: MEDIA_PREFIX,
      mkdir: async () => undefined, // the store creates folders as it writes
      copyFile: async (from, to) => {
        const bytes = await store.read(from);
        if (!bytes) throw new Error(`staged cover missing: ${from}`);
        await store.commit([{ path: to, content: bytes }], `content(admin): promote cover ${item.slug}`);
      },
    });
    return "promoted";
  }
  const bytes = await store.read(published);
  if (!bytes) return "none";
  const changes: Change[] = [];
  if (!(await store.exists(staged))) changes.push({ path: staged, content: bytes }); // keep the only copy, off the site
  changes.push({ path: published, content: null });
  await store.commit(changes, `content(admin): withdraw cover ${item.slug}`);
  return "withdrawn";
}
