// Loads a collection's rows from its store (server only). Items: content/items (drafts included, the admin sees
// everything); series and categories: labels.json; tags: derived from items; topics: topics.yaml; CV: cv-facts.json.
import fs from "node:fs";
import path from "node:path";
import { contentDir } from "@/lib/content";
import { coverUrl } from "@/lib/images/staged";
import { getItems } from "@/lib/items";
import { MODES, type Item, type Mode } from "@/lib/schema";
import { readTopics } from "@/lib/topics/store";
import { COLLECTIONS, inCollection, type Collection } from "./collections";
import { entryHref } from "./editor/registry";
import type { Row } from "./list";
import { CategoryLabel, CvFact, SeriesLabel } from "./schemas";

/** The entry editor's address (G23): /admin/content/<collection key>/<slug>/. */
export const editHref = (i: Pick<Item, "mode" | "slug" | "type">): string => {
  const key = COLLECTIONS.find((c) => c.source === "items" && inCollection(c, i))?.key;
  return key ? entryHref(key, encodeURIComponent(i.slug)) : `/admin/content/item/?mode=${i.mode}&slug=${encodeURIComponent(i.slug)}`;
};

/** The list view of the first item collection that holds `mode` (where a category or series link goes). */
const listOfMode = (mode: Mode): string =>
  `/admin/content/${COLLECTIONS.find((c) => c.source === "items" && c.filter.mode === mode)?.key ?? ""}/`;

export interface Labels {
  categories: Record<string, CategoryLabel>;
  series: Record<string, SeriesLabel>;
}

/** The controlled labels. A missing labels.json is an empty list; a malformed one throws. */
export function readLabels(): Labels {
  const file = path.join(contentDir(), "labels.json");
  if (!fs.existsSync(file)) return { categories: {}, series: {} };
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
  const categories: Labels["categories"] = {};
  const series: Labels["series"] = {};
  for (const [k, v] of Object.entries((raw.categories ?? {}) as Record<string, unknown>)) {
    const p = CategoryLabel.safeParse(v);
    if (p.success) categories[k] = p.data;
  }
  for (const [k, v] of Object.entries((raw.series ?? {}) as Record<string, unknown>)) {
    const p = SeriesLabel.safeParse(v);
    if (p.success) series[k] = p.data;
  }
  return { categories, series };
}

export const cvFile = (): string => path.join(contentDir(), "cv-facts.json");

export function readCvFacts(): CvFact[] {
  const file = cvFile();
  if (!fs.existsSync(file)) return [];
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { facts?: unknown[] };
  return (raw.facts ?? []).flatMap((f) => {
    const p = CvFact.safeParse(f);
    return p.success ? [p.data] : [];
  });
}

export function itemRow(i: Item): Row {
  return {
    id: `${i.mode}/${i.slug}`,
    title: i.title,
    mode: i.mode,
    type: i.type,
    status: i.status,
    category: i.category,
    series: i.series?.slug,
    date: i.publishedAt,
    cover: coverUrl(i.image?.src),
    href: editHref(i),
    meta: i.summary || undefined,
    sample: i.sample,
    text: [i.summary, i.abstract ?? "", i.category, i.series?.slug ?? "", i.tags.join(" "), i.body].join(" "),
  };
}

/** The most recently changed items of every mode (the Content Manager's front page). */
export function recentItems(n = 20): Array<{ row: Row; changed: string }> {
  return getItems({ includeDrafts: true })
    .map((i) => ({ row: itemRow(i), changed: i.updatedAt ?? i.publishedAt }))
    .sort((a, b) => b.changed.localeCompare(a.changed) || (a.row.id < b.row.id ? -1 : 1))
    .slice(0, n);
}

/** Every row of a collection, unsorted. Throws when a store file is malformed (the page says which). */
export async function loadRows(c: Collection): Promise<Row[]> {
  switch (c.source) {
    case "items":
      return getItems({ includeDrafts: true }).filter((i) => inCollection(c, i)).map(itemRow);
    case "labels": {
      const labels = readLabels();
      const items = getItems({ includeDrafts: true });
      if (c.key === "categories") {
        return Object.entries(labels.categories).map(([slug, l]) => ({
          id: slug,
          title: l.he,
          mode: l.modes[0],
          modes: l.modes,
          count: items.filter((i) => i.category === slug).length,
          meta: l.scope,
          href: `${listOfMode(l.modes[0])}?category=${slug}`,
          text: `${slug} ${l.scope ?? ""}`,
        }));
      }
      return Object.entries(labels.series).map(([slug, l]) => ({
        id: slug,
        title: l.he,
        mode: l.mode,
        count: items.filter((i) => i.mode === l.mode && i.series?.slug === slug).length,
        meta: l.basis,
        href: `${listOfMode(l.mode)}?series=${slug}`,
        text: `${slug} ${l.basis ?? ""}`,
      }));
    }
    case "derived": {
      const byTag = new Map<string, { count: number; modes: Set<Mode> }>();
      for (const i of getItems({ includeDrafts: true })) {
        for (const t of i.tags) {
          const e = byTag.get(t) ?? { count: 0, modes: new Set<Mode>() };
          e.count++;
          e.modes.add(i.mode);
          byTag.set(t, e);
        }
      }
      return [...byTag].map(([tag, e]) => {
        const modes = MODES.filter((m) => e.modes.has(m));
        return { id: tag, title: tag, mode: modes[0], modes, count: e.count, text: tag };
      });
    }
    case "topics": {
      const file = await readTopics();
      return file.topics.map((t) => ({
        id: t.id,
        title: t.topic,
        mode: t.mode,
        status: t.status,
        priority: t.priority,
        date: t.createdAt,
        meta: t.angle || undefined,
        href: `/admin/topics/#topic-${t.id}`,
        text: `${t.angle} ${t.sources.join(" ")} ${(t.queries ?? []).join(" ")}`,
      }));
    }
    case "cv":
      return readCvFacts().map((f) => ({
        id: f.id,
        title: f.text,
        status: f.status,
        category: f.cv,
        flags: f.flags,
        meta: f.source?.section,
        text: `${f.original ?? ""} ${f.cv} ${f.flags.join(" ")}`,
      }));
  }
}
