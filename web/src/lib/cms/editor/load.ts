// Everything an editor page needs, read on the server: the collection, the item (edit) or a template draft (create),
// the picker options, the cover thumbnail and whether the cover can be regenerated. Server-only.
import fs from "node:fs";
import path from "node:path";
import { ABSENT_VERSION, getContentStore, type ContentStore } from "@/lib/content-store";
import { itemVersion, listItems, readItemFrom } from "@/lib/editor";
import { registeredTags } from "@/lib/items";
import { previewDrafts } from "@/lib/preview";
import type { Item, ItemType } from "@/lib/schema";
import { ENTRY_TYPES, type EntryDraft } from "./fields";
import { defaultRegenerateDeps, mediaDirs, stagedFile, stagedThumb } from "./media";
import { editorOptions, type EditorOptions } from "./options";
import { resolveCollection, type EntryCollection } from "./registry";
import { draftFromItem } from "./save";
import { newDraft } from "./templates";

export interface EditorData {
  collection: EntryCollection;
  intent: "create" | "edit";
  initial: EntryDraft;
  options: EditorOptions;
  draftsVisible: boolean;
  coverThumb?: string;
  sourceLabel?: string;
  updatedAt?: string;
  canRegenerate: boolean;
  title?: string;
  /** The entry's version when loaded (itemVersion; "absent" for a new one): sent back with the save. */
  version: string;
}

export type EditorLoad =
  | { kind: "ok"; data: EditorData }
  | { kind: "unknown" }
  | { kind: "other"; label: string }
  | { kind: "missing"; collection: EntryCollection }
  | { kind: "load-error"; collection?: EntryCollection }
  | { kind: "choose-type"; collection: EntryCollection };

/** Where the admin can see a cover: its public file, or the staged copy through the guarded route. */
export function coverThumb(src: string): string | undefined {
  if (!src) return undefined;
  const dirs = mediaDirs();
  const m = /^\/media\/([a-z0-9][a-z0-9-]*)\/cover\.webp$/.exec(src);
  const pub = path.join(dirs.publicMediaDir, ...src.replace(/^\/media\//, "").split("/"));
  if (src.startsWith("/media/") && !src.includes("..") && fs.existsSync(pub)) return src;
  if (m && stagedFile(m[1], dirs)) return stagedThumb(m[1]);
  return undefined;
}

function common(c: EntryCollection, items: Item[], draft: EntryDraft) {
  return {
    collection: c,
    options: editorOptions(items, c.mode, registeredTags(c.mode)),
    draftsVisible: previewDrafts(),
    coverThumb: coverThumb(draft.coverSrc),
    canRegenerate: Boolean(draft.slug) && defaultRegenerateDeps().hasBrief(draft.slug),
  };
}

/**
 * The entry itself is read through the ContentStore (on Vercel the branch head), so a save that has not deployed yet
 * is what the editor shows and what the next save starts from. The picker options still come from the deployed list.
 */
export async function loadEdit(collectionKey: string, slug: string, store: ContentStore = getContentStore()): Promise<EditorLoad> {
  const r = resolveCollection(collectionKey);
  if (r.kind === "unknown") return { kind: "unknown" };
  if (r.kind === "other") return { kind: "other", label: r.label };
  const c = r.collection;
  let items: Item[];
  let item: Item | undefined;
  let version: string;
  try {
    items = listItems();
    item = await readItemFrom(store, c.mode, slug);
    version = await itemVersion(store, c.mode, slug);
  } catch {
    return { kind: "load-error", collection: c };
  }
  if (!item || !c.types.includes(item.type)) return { kind: "missing", collection: c };
  const initial = draftFromItem(item);
  return {
    kind: "ok",
    data: {
      ...common(c, items, initial),
      intent: "edit",
      initial,
      sourceLabel: item.source ? `${item.source.kind}: ${item.source.ref}` : undefined,
      updatedAt: item.updatedAt,
      title: item.title,
      version,
    },
  };
}

export function loadCreate(collectionKey: string, type: string | undefined): EditorLoad {
  const r = resolveCollection(collectionKey);
  if (r.kind === "unknown") return { kind: "unknown" };
  if (r.kind === "other") return { kind: "other", label: r.label };
  const c = r.collection;
  const chosen = (ENTRY_TYPES as readonly string[]).includes(type ?? "") && c.types.includes(type as ItemType) ? (type as ItemType) : undefined;
  const t = chosen ?? (c.types.length === 1 ? c.types[0] : undefined); // several types: the template chooser
  if (!t) return { kind: "choose-type", collection: c };
  let items: Item[];
  try {
    items = listItems();
  } catch {
    return { kind: "load-error", collection: c };
  }
  const initial = newDraft(c.mode, t);
  return { kind: "ok", data: { ...common(c, items, initial), intent: "create", initial, version: ABSENT_VERSION } };
}
