// The entry editor's field model: client-safe (no node imports), shared by the form (validation on blur) and the
// server (the same rules run again before lib/editor.ts's itemForm and ContentItem). MODES and TYPES are copied from
// lib/schema.ts because that module imports node:path; tests/unit/cms-editor.test.ts asserts they stay equal, and that
// entryPath() matches lib/routes.ts itemPath().
import { EDITOR_COPY } from "./copy";

export const ENTRY_MODES = ["developer", "together", "philosopher"] as const;
export const ENTRY_TYPES = ["post", "article", "study", "project"] as const;
export type EntryMode = (typeof ENTRY_MODES)[number];
export type EntryType = (typeof ENTRY_TYPES)[number];
export const COVER_PROVIDERS = ["codex", "gemini", "placeholder", "manual"] as const;
export type CoverProvider = (typeof COVER_PROVIDERS)[number];

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const SERIES_RE = /^(?:[a-z0-9][a-z0-9-]{0,80})?$/;
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** A Media Library file: /media/<path>.<webp|png|jpg|jpeg>, no dot segments. */
export const MEDIA_SRC_RE = /^\/media\/(?:[a-z0-9][a-z0-9-]*\/)+[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g)$/;

/** An item's own managed cover is /media/<its slug>/cover.webp; another item's must not be picked (unpublishing that item deletes the file). */
export function foreignManagedCover(src: string, slug: string): boolean {
  const m = /^\/media\/([a-z0-9][a-z0-9-]*)\/cover\.webp$/.exec(src);
  return Boolean(m && m[1] !== slug);
}

/** What the form edits. Everything a file carries beyond these fields is kept by the server as it is. */
export interface EntryDraft {
  mode: EntryMode;
  slug: string;
  type: EntryType;
  title: string;
  summary: string;
  category: string;
  seriesSlug: string;
  seriesOrder: string;
  tags: string[];
  status: "draft" | "published";
  publishedAt: string;
  comments: boolean;
  abstract: string;
  body: string;
  coverSrc: string;
  coverAlt: string;
  coverPrompt: string;
  coverProvider: CoverProvider;
  sourceNote: string;
}

export type FieldName = keyof EntryDraft;
export type FieldErrors = Partial<Record<FieldName, string>>;

/** The order fields are checked and listed in the error summary (also the focus order on submit). */
export const FIELD_ORDER: FieldName[] = [
  "title", "slug", "summary", "mode", "type", "category", "seriesSlug", "seriesOrder", "tags", "publishedAt",
  "coverSrc", "coverAlt", "sourceNote", "abstract", "body",
];

export const FIELD_LABEL: Partial<Record<FieldName, string>> = {
  title: EDITOR_COPY.title, slug: EDITOR_COPY.slug, summary: EDITOR_COPY.summary, mode: EDITOR_COPY.mode,
  type: EDITOR_COPY.type, category: EDITOR_COPY.category, seriesSlug: EDITOR_COPY.series,
  seriesOrder: EDITOR_COPY.seriesOrder, tags: EDITOR_COPY.tags, publishedAt: EDITOR_COPY.publishedAt,
  coverSrc: EDITOR_COPY.groupCover, coverAlt: EDITOR_COPY.coverAlt, sourceNote: EDITOR_COPY.sourceNote,
  abstract: EDITOR_COPY.abstract, body: EDITOR_COPY.body,
};

export interface FieldContext {
  /** Slugs already used in the draft's mode (create only; an edit never changes its slug). */
  takenSlugs?: readonly string[];
  intent?: "create" | "edit";
  modes?: readonly EntryMode[];
  types?: readonly EntryType[];
}

const v = EDITOR_COPY.v;

const isRealDay = (s: string): boolean => {
  if (!DAY_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** One field's error, or undefined. Pure: the same function runs on blur, on submit and on the server. */
export function validateField(name: FieldName, d: EntryDraft, ctx: FieldContext = {}): string | undefined {
  switch (name) {
    case "title":
      if (!d.title.trim()) return v.titleRequired;
      if (d.title.trim().length > 200) return v.titleLong;
      return undefined;
    case "slug":
      if (!d.slug) return v.slugRequired;
      if (!SLUG_RE.test(d.slug)) return v.slugFormat;
      if (ctx.intent === "create" && ctx.takenSlugs?.includes(d.slug)) return v.slugTaken;
      return undefined;
    case "summary":
      return d.summary.trim().length > 500 ? v.summaryLong : undefined;
    case "mode":
      return ctx.modes && !ctx.modes.includes(d.mode) ? v.modeNotAllowed : undefined;
    case "type":
      return ctx.types && !ctx.types.includes(d.type) ? v.typeNotAllowed : undefined;
    case "category":
      if (!d.category.trim()) return v.categoryRequired;
      return d.category.trim().length > 80 ? v.categoryLong : undefined;
    case "seriesSlug":
      return SERIES_RE.test(d.seriesSlug.trim()) ? undefined : v.seriesFormat;
    case "seriesOrder":
      if (!d.seriesSlug.trim()) return d.seriesOrder.trim() && !/^\d{1,4}$/.test(d.seriesOrder.trim()) ? v.orderFormat : undefined;
      if (!d.seriesOrder.trim()) return v.orderRequired;
      return /^\d{1,4}$/.test(d.seriesOrder.trim()) && Number(d.seriesOrder) >= 1 ? undefined : v.orderFormat;
    case "tags":
      return d.tags.join(", ").length > 300 ? v.tagsLong : undefined;
    case "publishedAt":
      return isRealDay(d.publishedAt) ? undefined : v.dateFormat;
    case "coverSrc":
      if (d.coverSrc && !MEDIA_SRC_RE.test(d.coverSrc)) return v.coverFormat;
      return foreignManagedCover(d.coverSrc, d.slug) ? v.coverOther : undefined;
    case "coverAlt":
      if (!d.coverSrc) return undefined;
      if (!d.coverAlt.trim()) return v.altRequired;
      return d.coverAlt.trim().length > 300 ? v.altLong : undefined;
    case "sourceNote":
      return d.sourceNote.trim().length > 300 ? v.noteLong : undefined;
    case "abstract":
      return d.abstract.trim().length > 3000 ? v.abstractLong : undefined;
    case "body":
      return d.body.length > 200_000 ? v.bodyLong : undefined;
    default:
      return undefined;
  }
}

/** Every field's error (empty object = valid). */
export function validateDraft(d: EntryDraft, ctx: FieldContext = {}): FieldErrors {
  const out: FieldErrors = {};
  for (const f of FIELD_ORDER) {
    const e = validateField(f, d, ctx);
    if (e) out[f] = e;
  }
  return out;
}

/** Tags from free text: split on commas (Latin and Hebrew), trimmed, de-duplicated, order kept. */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const t of raw.split(/[,،]/)) {
    const s = t.trim().replace(/\s+/g, " ");
    if (s) seen.add(s);
  }
  return [...seen];
}

/** The public page of an entry (the same rule as lib/routes.ts itemPath; a test keeps them equal). */
export function entryPath(d: Pick<EntryDraft, "mode" | "type" | "slug">): string {
  if (d.mode === "developer") return d.type === "project" ? `/developer/projects/${d.slug}/` : `/developer/blog/${d.slug}/`;
  if (d.mode === "together") return `/together/posts/${d.slug}/`;
  return d.type === "article" ? `/philosopher/articles/${d.slug}/` : `/philosopher/posts/${d.slug}/`;
}

/** The Markdown headings of a body, for the chapter outline: level 2 = chapter, 3 = sub-chapter. Fenced code skipped. */
export function outlineOf(body: string): { level: 2 | 3; text: string; line: number }[] {
  const out: { level: 2 | 3; text: string; line: number }[] = [];
  let fence = false;
  body.split("\n").forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) fence = !fence;
    if (fence) return;
    const m = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(l);
    if (m) out.push({ level: m[1].length as 2 | 3, text: m[2], line: i });
  });
  return out;
}

export const wordCount = (body: string): number => (body.match(/[\p{L}\p{N}][\p{L}\p{N}'"׳״-]*/gu) ?? []).length;
