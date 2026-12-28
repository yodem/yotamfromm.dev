// The entry editor's view of the CMS registry (lib/cms/collections.ts). The only file in the editor that reads
// COLLECTIONS: an item collection becomes a plain, serialisable record (one mode, its types, its create buttons)
// that a server page can hand to the client form. Server-side (collections.ts imports the zod schemas).
import { getCollection, type Collection } from "@/lib/cms/collections";
import type { ItemType, Mode } from "@/lib/schema";
import { ENTRY_TYPES } from "./fields";

export interface EntryCollection {
  key: string;
  label: string;
  labelOne: string;
  mode: Mode;
  types: ItemType[];
  create: { type: ItemType; label: string }[];
}

export type ResolvedCollection =
  | { kind: "items"; collection: EntryCollection }
  | { kind: "other"; label: string }
  | { kind: "unknown" };

export function toEntryCollection(c: Collection): EntryCollection | undefined {
  if (c.source !== "items" || !c.filter.mode) return undefined;
  const types = (c.filter.types ?? ENTRY_TYPES) as readonly ItemType[];
  return {
    key: c.key,
    label: c.label,
    labelOne: c.labelOne,
    mode: c.filter.mode,
    types: [...types],
    create: c.create.filter((t) => t.mode === c.filter.mode && types.includes(t.type)).map((t) => ({ type: t.type, label: t.label })),
  };
}

export function resolveCollection(key: string): ResolvedCollection {
  const c = getCollection(key);
  if (!c) return { kind: "unknown" };
  const e = toEntryCollection(c);
  return e ? { kind: "items", collection: e } : { kind: "other", label: c.label };
}

/** The editor's address for an entry. */
export const entryHref = (collection: string, slug: string): string => `/admin/content/${collection}/${slug}/`;
export const newEntryHref = (collection: string, type?: string): string =>
  `/admin/content/${collection}/new/${type ? `?type=${encodeURIComponent(type)}` : ""}`;
