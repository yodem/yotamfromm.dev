// The developer side's data, in one place (R-TE-17, R-SS-21). Every developer page reads its projects and posts
// through here, so a hidden item (front matter `status: hidden`) is dropped from lists, static params and lookups
// even where the shared loader still returns it (the local draft preview). Nothing here lists a slug: hiding or
// showing a project is a content edit.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { contentDir, developerProjects, developerWriting } from "@/lib/content";
import type { Item } from "@/lib/schema";
import { newestFirst } from "@/components/ui/ItemGridSections";

export const PROJECT_OUTCOMES = ["shipped", "active", "paused", "failed"] as const;
export type ProjectOutcome = (typeof PROJECT_OUTCOMES)[number];

// The shared loader (lib/items.ts) parses front matter with the ContentItem schema, which drops keys it does not know
// (`outcome`, `hidden`). Until the schema carries them, read those two straight from the item's own file. Cached per
// slug. When the schema keeps them on the item, the item's own value wins and this fallback is never reached.
const rawCache = new Map<string, Record<string, unknown>>();
function rawFrontMatter(i: { mode?: string; slug?: string }): Record<string, unknown> {
  if (!i.slug) return {};
  const key = `${i.mode ?? "developer"}/${i.slug}`;
  let hit = rawCache.get(key);
  if (!hit) {
    try {
      hit = matter(fs.readFileSync(path.join(contentDir(), "items", i.mode ?? "developer", `${i.slug}.md`), "utf8")).data;
    } catch {
      hit = {};
    }
    rawCache.set(key, hit);
  }
  return hit;
}
const field = (i: object, name: string): unknown => (i as Record<string, unknown>)[name] ?? rawFrontMatter(i)[name];

/**
 * True for an item the owner has hidden: it appears nowhere (not even in the local draft preview) and its URL is a 404.
 * Front matter `status: hidden` or `hidden: true`. A plain `draft` is also kept off every public output by the loader.
 */
export const isHidden = (i: { status: string }): boolean => i.status === "hidden" || field(i, "status") === "hidden" || field(i, "hidden") === true;

export const visible = <T extends { status: string }>(items: readonly T[]): T[] => items.filter((i) => !isHidden(i));

/** The project's outcome (front matter `outcome`), or undefined when it has none or an unknown one. */
export function outcomeOf(i: object): ProjectOutcome | undefined {
  const v = field(i, "outcome");
  return typeof v === "string" && (PROJECT_OUTCOMES as readonly string[]).includes(v) ? (v as ProjectOutcome) : undefined;
}

export const projects = (): Item[] => visible(developerProjects());
export const posts = (): Item[] => visible(developerWriting());

const HOME_OUTCOME_ORDER: readonly ProjectOutcome[] = ["active", "shipped", "paused", "failed"];

/** Projects in the order the developer home shows them: by outcome (active, shipped, paused, failed: not the PROJECT_OUTCOMES order), newest first within one. A project with no outcome goes last. */
export function byOutcome(items: readonly Item[]): Item[] {
  const rank = (i: Item) => {
    const o = outcomeOf(i);
    return o ? HOME_OUTCOME_ORDER.indexOf(o) : HOME_OUTCOME_ORDER.length;
  };
  return newestFirst([...items]).sort((a, b) => rank(a) - rank(b));
}
