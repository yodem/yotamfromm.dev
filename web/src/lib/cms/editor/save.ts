// Save and publish one entry from the CMS editor. The write goes through the existing editor service
// (lib/editor.ts saveItem: its strict field allowlist, the ContentItem check and the atomic write), in the same order
// as /api/admin/items: an unpublish withdraws the public cover first, then the item is saved, then a publish promotes
// the staged cover, then the pages are revalidated.
// saveItem's form has no cover or source-note fields, so those two are applied right after it as one more
// validated, atomic frontmatter patch on the same file (checked against ContentItem, confined to content/items).
// Server-only.
import path from "node:path";
import matter from "gray-matter";
import { contentDir } from "@/lib/content";
import { getContentStore, itemPath, type ContentStore } from "@/lib/content-store";
import { unregisteredTags } from "@/lib/items";
import { itemForm, readItemFrom, saveItem, syncCover, type ItemForm } from "@/lib/editor";
import { ContentItem, type Item } from "@/lib/schema";
import { COVER_PROVIDERS, ENTRY_MODES, ENTRY_TYPES, SLUG_RE, validateDraft, type EntryDraft, type FieldErrors } from "./fields";
import { EDITOR_COPY } from "./copy";
import type { EntryCollection } from "./registry";
import { changedText, checkSafety, loadPatterns, nameText } from "../safety";

/** An item as the form edits it. */
export function draftFromItem(i: Item): EntryDraft {
  return {
    mode: i.mode,
    slug: i.slug,
    type: i.type,
    title: i.title,
    summary: i.summary,
    category: i.category,
    seriesSlug: i.series?.slug ?? "",
    seriesOrder: i.series ? String(i.series.order) : "",
    tags: [...i.tags],
    status: i.status,
    publishedAt: i.publishedAt,
    comments: i.comments,
    abstract: i.abstract ?? "",
    body: i.body,
    coverSrc: i.image?.src ?? "",
    coverAlt: i.image?.alt ?? "",
    coverPrompt: i.image?.prompt ?? "",
    coverProvider: i.image?.provider ?? "manual",
    sourceNote: i.source?.note ?? "",
  };
}

const str = (v: unknown, max = 200_000): string => (typeof v === "string" ? v.slice(0, max) : "");

/** A draft from untrusted JSON: unknown keys dropped, every field coerced to its type (validation comes after). */
export function parseDraft(raw: unknown): EntryDraft | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const mode = str(r.mode) as EntryDraft["mode"];
  const type = str(r.type) as EntryDraft["type"];
  if (!ENTRY_MODES.includes(mode) || !ENTRY_TYPES.includes(type)) return undefined;
  const provider = str(r.coverProvider) as EntryDraft["coverProvider"];
  return {
    mode,
    type,
    slug: str(r.slug, 100),
    title: str(r.title, 1000),
    summary: str(r.summary, 2000),
    category: str(r.category, 500),
    seriesSlug: str(r.seriesSlug, 200),
    seriesOrder: str(r.seriesOrder, 10),
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter(Boolean).slice(0, 100) : [],
    status: r.status === "published" ? "published" : "draft",
    publishedAt: str(r.publishedAt, 20),
    comments: r.comments === true,
    abstract: str(r.abstract, 10_000),
    body: str(r.body, 400_000),
    coverSrc: str(r.coverSrc, 300),
    coverAlt: str(r.coverAlt, 1000),
    coverPrompt: str(r.coverPrompt, 20_000),
    coverProvider: COVER_PROVIDERS.includes(provider) ? provider : "manual",
    sourceNote: str(r.sourceNote, 1000),
  };
}

export const toItemForm = (d: EntryDraft, intent: "create" | "edit"): ItemForm => ({
  intent,
  mode: d.mode,
  slug: d.slug,
  type: d.type,
  title: d.title,
  summary: d.summary,
  category: d.category,
  seriesSlug: d.seriesSlug.trim(),
  seriesOrder: d.seriesSlug.trim() ? d.seriesOrder.trim() : "",
  tags: d.tags.join(", "),
  status: d.status,
  publishedAt: d.publishedAt,
  comments: d.comments,
  abstract: d.abstract,
  body: d.body,
});

/** Field errors for a draft in a collection: the shared rules, then lib/editor.ts's own form schema. */
export function checkEntry(d: EntryDraft, intent: "create" | "edit", c: EntryCollection, takenSlugs: readonly string[]): FieldErrors {
  const errors = validateDraft(d, { intent, takenSlugs, modes: [c.mode], types: c.types });
  if (Object.keys(errors).length) return errors;
  const parsed = itemForm.safeParse(toItemForm(d, intent));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "body") as keyof EntryDraft;
      errors[k in d ? k : "body"] ??= EDITOR_COPY.errors.invalid;
    }
  }
  // Tags must be in this mode's registry (content/tags.json), the same rule every read applies.
  if (!errors.tags && unregisteredTags(c.mode, d.tags).length) errors.tags = EDITOR_COPY.v.tagsUnknown;
  return errors;
}

const itemsRoot = () => path.resolve(contentDir(), "items");

/** The file of an item, asserted to stay inside content/items/<mode>/. */
export function entryFile(mode: string, slug: string): string {
  if (!SLUG_RE.test(slug) || !(ENTRY_MODES as readonly string[]).includes(mode)) throw new Error("unsafe entry path");
  const file = path.resolve(itemsRoot(), mode, `${slug}.md`);
  if (path.dirname(file) !== path.join(itemsRoot(), mode)) throw new Error("unsafe entry path");
  return file;
}

/** The ContentStore path of an item, with the same guards as entryFile. */
export function entryPath(mode: string, slug: string): string {
  entryFile(mode, slug); // throws on an unsafe mode or slug
  return itemPath(mode, slug);
}

/** Apply the cover (image) and the source note to a saved item: one validated write through the ContentStore. */
export async function patchExtras(d: EntryDraft, store: ContentStore = getContentStore()): Promise<void> {
  const file = entryPath(d.mode, d.slug);
  const text = await store.read(file, "utf8");
  if (text === null) throw new Error("item to patch is missing");
  const parsed = matter(text);
  const data: Record<string, unknown> = { ...parsed.data };
  if (d.coverSrc) {
    data.image = { src: d.coverSrc, alt: d.coverAlt.trim(), prompt: d.coverPrompt, provider: d.coverProvider };
  } else delete data.image;
  const note = d.sourceNote.trim();
  const source = data.source && typeof data.source === "object" ? { ...(data.source as Record<string, unknown>) } : undefined;
  if (source) {
    if (note) source.note = note;
    else delete source.note;
    data.source = source;
  } else if (note) data.source = { kind: "manual", ref: "admin", note };
  if (!ContentItem.safeParse(data).success) throw new Error("patched item fails ContentItem");
  await store.commit([{ path: file, content: matter.stringify(parsed.content, data) }], `content(admin): extras ${d.mode}/${d.slug}`);
}

/** Does the item's frontmatter already say what the draft's cover and note say (then no second write is needed)? */
function extrasMatch(i: Item | undefined, d: EntryDraft): boolean {
  if (!i) return false;
  const img = i.image;
  const sameImage = d.coverSrc
    ? Boolean(img && img.src === d.coverSrc && img.alt === d.coverAlt.trim() && img.prompt === d.coverPrompt && img.provider === d.coverProvider)
    : !img;
  return sameImage && (i.source?.note ?? "") === d.sourceNote.trim();
}

export type SaveEntryResult =
  | {
      ok: true;
      mode: string;
      slug: string;
      status: "draft" | "published";
      cover: "promoted" | "withdrawn" | "none" | "failed";
      extras: "ok" | "failed";
    }
  | { ok: false; error: "invalid"; fields: FieldErrors }
  | { ok: false; error: "exists" | "missing" | "cover" }
  | { ok: false; error: "safety"; pattern: string };

export interface SaveDeps {
  revalidate: () => void;
  /** Safety patterns (default: loaded from scripts/safety-patterns.txt; null = unavailable, which blocks every save). */
  patterns?: RegExp[] | null;
  /** Where the writes go (default: the configured ContentStore). The admin route passes a buffered one and flushes once. */
  store?: ContentStore;
}

/** The whole save. The caller has already checked the admin, the editor mode, Origin and the CSRF token. */
export async function saveEntry(
  d: EntryDraft,
  intent: "create" | "edit",
  c: EntryCollection,
  takenSlugs: readonly string[],
  deps: SaveDeps,
): Promise<SaveEntryResult> {
  const fields = checkEntry(d, intent, c, takenSlugs);
  if (Object.keys(fields).length) return { ok: false, error: "invalid", fields };
  const f = toItemForm(d, intent);
  // The same gate as bulk publish, for drafts too: the content repo is public, so a saved draft can be read at once and
  // stays in its history. Credentials or private infrastructure never reach it through the editor.
  // A draft is scanned for what this save changes, so an item with a match already in the repo can still be taken down;
  // a published one in full, except an unchanged cover prompt (never shown on the site).
  const stored = intent === "edit" ? await readItemFrom(deps.store ?? getContentStore(), d.mode, d.slug).catch(() => undefined) : undefined;
  const prompt = changedText([[d.coverPrompt, stored?.image?.prompt]]);
  // The slug is a public path and part of the commit message; the series slug is a public path too.
  const text =
    f.status === "published"
      ? [nameText(f.slug), nameText(f.seriesSlug), d.title, d.summary, d.abstract, d.category, ...d.tags, nameText(d.coverSrc), d.coverAlt, prompt, d.sourceNote, d.body].join("\n")
      : changedText([
          [nameText(f.slug), stored && nameText(stored.slug)], [nameText(f.seriesSlug), stored?.series && nameText(stored.series.slug)],
          [d.title, stored?.title], [d.summary, stored?.summary], [d.abstract, stored?.abstract], [d.category, stored?.category],
          [d.tags.join("\n"), stored?.tags.join("\n")], [nameText(d.coverSrc), stored?.image && nameText(stored.image.src)], [d.coverAlt, stored?.image?.alt],
          [d.coverPrompt, stored?.image?.prompt], [d.sourceNote, stored?.source?.note], [d.body, stored?.body],
        ]);
  const verdict = checkSafety(text, deps.patterns === undefined ? loadPatterns() : deps.patterns);
  if (!verdict.ok) return { ok: false, error: "safety", pattern: verdict.pattern };
  let cover: "promoted" | "withdrawn" | "none" | "failed" = "none";
  if (f.status === "draft") {
    try {
      cover = await syncCover({ slug: f.slug, status: "draft" }, undefined, deps.store);
    } catch {
      return { ok: false, error: "cover" };
    }
  }
  const saved = await saveItem(f, deps.store);
  if (!saved.ok) {
    if (saved.error !== "invalid") return { ok: false, error: saved.error };
    return { ok: false, error: "invalid", fields: saved.tags ? { tags: EDITOR_COPY.v.tagsUnknown } : { body: EDITOR_COPY.errors.invalid } };
  }
  let extras: "ok" | "failed" = "ok";
  try {
    // Compared with the item as this action's store now holds it (just saved), never the deployed copy, which can be
    // a deploy behind and would hide a needed patch.
    if (!extrasMatch(await readItemFrom(deps.store ?? getContentStore(), d.mode, d.slug), d)) await patchExtras(d, deps.store);
  } catch {
    extras = "failed";
  }
  if (f.status === "published") {
    try {
      cover = await syncCover({ slug: f.slug, status: "published" }, undefined, deps.store);
    } catch {
      cover = "failed";
    }
  }
  deps.revalidate();
  return { ok: true, mode: d.mode, slug: d.slug, status: f.status, cover, extras };
}
