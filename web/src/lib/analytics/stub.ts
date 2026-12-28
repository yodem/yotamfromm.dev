// The stub dataset: fixed, made-up numbers so the admin screen and /content ideate can be exercised without GA4 or a
// database. Every report built from it carries stub: true and the screen shows a banner. Never mistaken for data:
// the counts are round, derived from the item's position only, and identical on every run.
import type { Item } from "../schema";
import type { Range } from "./types";

type Ref = Pick<Item, "mode" | "slug" | "publishedAt">;

/** Views per "mode/slug": the newest items in each mode get 40, 30, 20, 10 (×4 for a month). */
export function stubViews(items: Ref[], range: Range): Map<string, number> {
  const out = new Map<string, number>();
  const factor = range === "month" ? 4 : 1;
  const byMode = new Map<string, Ref[]>();
  for (const i of items) byMode.set(i.mode, [...(byMode.get(i.mode) ?? []), i]);
  for (const list of byMode.values()) {
    const newest = [...list].sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || a.slug.localeCompare(b.slug));
    newest.slice(0, 4).forEach((i, n) => out.set(`${i.mode}/${i.slug}`, (40 - n * 10) * factor));
  }
  return out;
}
