// The admin dashboard's arithmetic (r10b AD1, R-UX-39, R-TE-17): pure functions over what the stores return, so the
// page and its test count the same way. No fs, no next/*: the e2e spec imports this file directly.
import { MODES, TYPES, type ItemType, type Mode } from "../../../lib/schema";
import type { TopItem } from "../../../lib/analytics/types";

type ItemRef = { mode: Mode; type: ItemType; status: "draft" | "published" };

export interface TypeCount {
  type: ItemType;
  published: number;
  draft: number;
}

export interface ModeCount {
  mode: Mode;
  /** One row per type that has at least one item in this mode, in the schema's type order. */
  types: TypeCount[];
  published: number;
  draft: number;
  /** Series labels that belong to this mode (labels.json). Series have no draft state. */
  series: number;
}

/** Content per mode, then per type: published and draft counts. Modes with no items still get their group. */
export function contentByMode(items: readonly ItemRef[], seriesModes: readonly Mode[]): ModeCount[] {
  return MODES.map((mode) => {
    const mine = items.filter((i) => i.mode === mode);
    const types = TYPES.flatMap((type) => {
      const of = mine.filter((i) => i.type === type);
      if (of.length === 0) return [];
      const published = of.filter((i) => i.status === "published").length;
      return [{ type, published, draft: of.length - published }];
    });
    const published = types.reduce((n, t) => n + t.published, 0);
    return { mode, types, published, draft: mine.length - published, series: seriesModes.filter((m) => m === mode).length };
  });
}

/** The 5 most read items across the modes, from the per-mode top lists (the overall top 5 is inside their union). */
export function topOverall(perMode: Record<Mode, TopItem[]>, n = 5): TopItem[] {
  const score = (t: TopItem) => t.siteViews ?? t.ga4Views ?? 0;
  return MODES.flatMap((m) => perMode[m] ?? [])
    .sort((a, b) => score(b) - score(a) || a.slug.localeCompare(b.slug))
    .slice(0, n);
}

/** The sum of a views map ("mode/slug" → views). */
export const totalViews = (views: ReadonlyMap<string, number>): number => [...views.values()].reduce((a, b) => a + b, 0);

/** Comments that arrived in the last `days` days and are still visible: what he has not looked at yet. */
export function newComments(comments: readonly { status: string; createdAt: string }[], now: Date, days: number): number {
  const since = now.getTime() - days * 86_400_000;
  return comments.filter((c) => c.status === "visible" && Date.parse(c.createdAt) >= since).length;
}
