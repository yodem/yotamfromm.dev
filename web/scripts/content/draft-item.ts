// Draft writer of the /content pipeline: turns a finished run into a content item file. The output is ALWAYS
// status: draft with a pipeline source note; there is no code path that writes "published". Publishing happens
// only when Yotam clicks publish in the admin panel. The shared ContentItem schema is injected (the CLI and
// the tests pass the real one) so this file needs no runtime import of another .ts file.
import matter from "gray-matter";
// with its extension: the pipeline runs this file with plain Node
import { createdOnCreate } from "../../src/lib/day.ts";
import type { ContentItem as ContentItemData, ItemType, Mode } from "../../src/lib/schema";

export interface DraftInput {
  mode: Mode;
  type: ItemType;
  slug: string;
  title: string;
  summary?: string;
  category: string;
  series?: { slug: string; order: number };
  tags?: string[];
  body: string;
  publishedAt: string;
  /** The day the piece was made (default: the earlier of today and publishedAt). */
  createdAt?: string;
  createdApprox?: boolean;
  abstract?: string;
  /** The run folder, e.g. content-runs/<slug>; becomes source.ref. */
  run: string;
  /** Not Yotam's own material (a sample): shown with the sample label. Pipeline drafts are his, so false. */
  sample?: boolean;
  image?: ContentItemData["image"];
}

export interface Schema {
  parse(data: unknown): ContentItemData;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The per-mode tag registry (content/tags.json). A tag outside it makes readMode throw, so no writer may emit one. */
export type TagRegistryData = Record<Mode, readonly string[]>;

/** The tags of `tags` that `mode`'s registry does not list. */
export function unregisteredDraftTags(registry: TagRegistryData, mode: Mode, tags: readonly string[]): string[] {
  const allowed = registry[mode] ?? [];
  return [...new Set(tags.filter((t) => !allowed.includes(t)))];
}

export function buildDraftItem(
  input: DraftInput,
  schema: Schema,
  registry?: TagRegistryData,
): { path: string; markdown: string; item: ContentItemData } {
  if ((input as { status?: unknown }).status !== undefined && (input as { status?: unknown }).status !== "draft") {
    throw new Error("the pipeline writes drafts only; publishing is Yotam's click in the admin panel");
  }
  if (!SLUG.test(input.slug)) throw new Error(`bad slug "${input.slug}" (lowercase latin, digits and dashes)`);
  const unknown = registry ? unregisteredDraftTags(registry, input.mode, input.tags ?? []) : [];
  if (unknown.length) {
    throw new Error(
      `unregistered tag(s) for ${input.mode}: ${unknown.join(", ")}. Register them in web/content/tags.json first ` +
        `(Yotam decides), or pick tags the registry lists; a draft with an unregistered tag would break the build.`,
    );
  }
  const data: Record<string, unknown> = {
    mode: input.mode,
    type: input.type,
    title: input.title,
    summary: input.summary ?? "",
    category: input.category,
    ...(input.series ? { series: input.series } : {}),
    tags: input.tags ?? [],
    // R-DW-01: the developer section is English; philosopher and together stay Hebrew.
    lang: input.mode === "developer" ? "en" : "he",
    status: "draft",
    publishedAt: input.publishedAt,
    createdAt: input.createdAt ?? createdOnCreate(input.publishedAt),
    ...(input.createdApprox ? { createdApprox: true } : {}),
    ...(input.image ? { image: input.image } : {}),
    source: { kind: "pipeline", ref: input.run, note: "נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם" },
    comments: input.mode !== "developer",
    sample: input.sample ?? false,
    ...(input.abstract ? { abstract: input.abstract } : {}),
  };
  const item = schema.parse(data);
  if (item.status !== "draft") throw new Error("the pipeline writes drafts only");
  const markdown = matter.stringify(`\n${input.body.trim()}\n`, data);
  return { path: `web/content/items/${input.mode}/${input.slug}.md`, markdown, item };
}
