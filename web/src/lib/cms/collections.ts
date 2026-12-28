// The CMS collection registry (G23, Strapi-like Content Manager). One entry per collection type in the admin
// sidebar. Shared contract: the list views (this folder), the entry editor and the sidebar all read COLLECTIONS.
//
// - `dir` is relative to contentDir() (CONTENT_DIR in tests): a folder of Markdown items, or one data file.
// - `filter` is DATA, not a function, so a client form can read a collection's defaults: the item collections are
//   a partition of content/items (every item lands in exactly one, tests/unit/cms-registry.test.ts).
// - `source` says which store backs it: items (Markdown + ContentItem), labels (labels.json), topics
//   (topics.yaml), cv (cv-facts.json) or derived (tags, computed from the items).
// Pure: no fs and no next/* imports (lib/schema.ts brings node:path only).
import type { z } from "zod";
import { ContentItem, type Item, type ItemType, type Mode } from "@/lib/schema";
import { Topic } from "@/lib/topics/schema";
import { CategoryLabel, CvFact, SeriesLabel, TagEntry } from "./schemas";

export const COLLECTION_KEYS = [
  "developer-posts",
  "projects",
  "philosopher-posts",
  "articles",
  "together-posts",
  "series",
  "categories",
  "tags",
  "topics",
  "cv",
] as const;
export type CollectionKey = (typeof COLLECTION_KEYS)[number];

export type CollectionSource = "items" | "labels" | "topics" | "cv" | "derived";

/** Which items belong to an item collection. Non-item collections leave it empty. */
export interface CollectionFilter {
  mode?: Mode;
  types?: readonly ItemType[];
}

/** Bulk actions a list view may offer (each is re-checked on the server against this list). */
export const BULK_ACTIONS = ["publish", "unpublish", "trash", "setCategory", "setSeries"] as const;
export type BulkAction = (typeof BULK_ACTIONS)[number];

export interface Collection {
  key: CollectionKey;
  /** Hebrew name in the sidebar and the list heading (plural). */
  label: string;
  /** Hebrew name of one entry ("פוסט חדש" etc.). */
  labelOne: string;
  dir: string;
  filter: CollectionFilter;
  schema: z.ZodTypeAny;
  source: CollectionSource;
  bulk: readonly BulkAction[];
  /** "Create new entry" templates: one button per type (items only). */
  create: ReadonlyArray<{ mode: Mode; type: ItemType; label: string }>;
}

const ITEM_BULK: readonly BulkAction[] = ["publish", "unpublish", "trash", "setCategory", "setSeries"];

export const COLLECTIONS: Collection[] = [
  {
    key: "developer-posts",
    label: "פוסטים של ה-Developer",
    labelOne: "פוסט",
    dir: "items/developer",
    filter: { mode: "developer", types: ["post", "article", "study"] },
    schema: ContentItem,
    source: "items",
    bulk: ITEM_BULK,
    create: [{ mode: "developer", type: "post", label: "פוסט חדש" }],
  },
  {
    key: "projects",
    label: "פרויקטים",
    labelOne: "פרויקט",
    dir: "items/developer",
    filter: { mode: "developer", types: ["project"] },
    schema: ContentItem,
    source: "items",
    bulk: ITEM_BULK,
    create: [{ mode: "developer", type: "project", label: "פרויקט חדש" }],
  },
  {
    key: "philosopher-posts",
    label: "פוסטים של הפילוסוף",
    labelOne: "פוסט",
    dir: "items/philosopher",
    filter: { mode: "philosopher", types: ["post", "study", "project"] },
    schema: ContentItem,
    source: "items",
    bulk: ITEM_BULK,
    create: [
      { mode: "philosopher", type: "post", label: "פוסט חדש" },
      { mode: "philosopher", type: "study", label: "סיכום לימוד חדש" },
    ],
  },
  {
    key: "articles",
    label: "מאמרים",
    labelOne: "מאמר",
    dir: "items/philosopher",
    filter: { mode: "philosopher", types: ["article"] },
    schema: ContentItem,
    source: "items",
    bulk: ITEM_BULK,
    create: [{ mode: "philosopher", type: "article", label: "מאמר חדש" }],
  },
  {
    key: "together-posts",
    label: "פוסטים של יחד",
    labelOne: "פוסט",
    dir: "items/together",
    filter: { mode: "together", types: ["post", "article", "study", "project"] },
    schema: ContentItem,
    source: "items",
    bulk: ITEM_BULK,
    create: [{ mode: "together", type: "post", label: "פוסט חדש" }],
  },
  {
    key: "series",
    label: "סדרות",
    labelOne: "סדרה",
    dir: "labels.json",
    filter: {},
    schema: SeriesLabel,
    source: "labels",
    bulk: [],
    create: [],
  },
  {
    key: "categories",
    label: "קטגוריות",
    labelOne: "קטגוריה",
    dir: "labels.json",
    filter: {},
    schema: CategoryLabel,
    source: "labels",
    bulk: [],
    create: [],
  },
  {
    key: "tags",
    label: "תגיות",
    labelOne: "תגית",
    dir: "items",
    filter: {},
    schema: TagEntry,
    source: "derived",
    bulk: [],
    create: [],
  },
  {
    key: "topics",
    label: "נושאים",
    labelOne: "נושא",
    dir: "topics.yaml",
    filter: {},
    schema: Topic,
    source: "topics",
    bulk: [],
    create: [],
  },
  {
    key: "cv",
    label: "קורות חיים",
    labelOne: "עובדה",
    dir: "cv-facts.json",
    filter: {},
    schema: CvFact,
    source: "cv",
    bulk: ["publish", "unpublish"],
    create: [],
  },
];

export const isCollectionKey = (k: string): k is CollectionKey => (COLLECTION_KEYS as readonly string[]).includes(k);

export function getCollection(key: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.key === key);
}

/** True when an item belongs to an item collection (by its filter). Always false for other sources. */
export function inCollection(c: Collection, item: Pick<Item, "mode" | "type">): boolean {
  if (c.source !== "items") return false;
  if (c.filter.mode && item.mode !== c.filter.mode) return false;
  if (c.filter.types && !c.filter.types.includes(item.type)) return false;
  return true;
}

/** The one item collection an item lives in (the item collections are a partition of content/items). */
export function collectionOfItem(item: Pick<Item, "mode" | "type">): Collection | undefined {
  return COLLECTIONS.find((c) => inCollection(c, item));
}
