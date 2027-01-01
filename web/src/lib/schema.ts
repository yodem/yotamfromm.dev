// The v3 content contract (frozen in docs/interface-v3.md). Every item under content/items/<mode>/<slug>.md
// carries this frontmatter. Phases 2-4 write items; only the schema's owner (Phase 1) changes this file.
import path from "node:path";
import { z } from "zod";
// with its extension: the pipeline scripts load this file with plain Node
import { isRealDay } from "./day.ts";

export const MODES = ["developer", "together", "philosopher"] as const;
export const TYPES = ["post", "article", "study", "project"] as const;
export const IMAGE_PROVIDERS = ["codex", "gemini", "placeholder", "manual"] as const;
export const SOURCE_KINDS = ["drive", "religousphilosophy", "manual", "pipeline"] as const;

export type Mode = (typeof MODES)[number];
export type ItemType = (typeof TYPES)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "a date must be YYYY-MM-DD").refine(isRealDay, "no such day in the calendar");

export const ContentItem = z.object({
  mode: z.enum(MODES),
  type: z.enum(TYPES),
  title: z.string().min(1),
  summary: z.string().default(""),
  category: z.string().min(1),
  series: z.object({ slug: z.string().min(1), order: z.number().int().min(1) }).optional(),
  tags: z.array(z.string().min(1)).default([]),
  /** The item's language: "he" everywhere; a developer item may be "en" (r12: the developer section is English). */
  lang: z.enum(["he", "en"]),
  status: z.enum(["draft", "published"]),
  publishedAt: isoDate,
  /** The day the piece was created; orders every list and is the date shown. Absent: publishedAt (lib/created.ts). */
  createdAt: isoDate.optional(),
  /** createdAt is an estimate: a reader sees month and year only. */
  createdApprox: z.boolean().optional(),
  updatedAt: isoDate.optional(),
  image: z
    .object({ src: z.string().min(1), alt: z.string().min(1), prompt: z.string(), provider: z.enum(IMAGE_PROVIDERS) })
    .optional(),
  source: z.object({ kind: z.enum(SOURCE_KINDS), ref: z.string().min(1), note: z.string().optional() }).optional(),
  /** Comments are open by default on Philosopher posts and articles; the renderer decides per mode and type. */
  comments: z.boolean().default(true),
  /** Not Yotam's own material: shown with the "דוגמה — יותם כותב את הגרסה האמיתית" label. */
  sample: z.boolean().default(false),
  /** Owner-hidden: kept off every public page, list, feed and twin, and its URL is a 404 (R-SS-21). Admin still sees it. */
  hidden: z.boolean().optional(),
  /** Articles only: the paper-format abstract. */
  abstract: z.string().optional(),
}).refine((i) => i.lang === "he" || i.mode === "developer", { message: "lang en is for developer items only", path: ["lang"] });

/** content/tags.json: the allowed tags per mode (G4). A tag outside its mode's list fails the load. */
export const TagRegistry = z.object({
  developer: z.array(z.string().min(1)),
  together: z.array(z.string().min(1)),
  philosopher: z.array(z.string().min(1)),
});
export type TagRegistry = z.infer<typeof TagRegistry>;

export type ContentItem = z.infer<typeof ContentItem>;
export type Item = ContentItem & { slug: string; body: string };

export const slugOf = (file: string): string => path.basename(file, path.extname(file));
