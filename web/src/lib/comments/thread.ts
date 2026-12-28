// Threading rules. Pure functions: no database, no network. The store lists a page's comments; these decide what
// a reply attaches to and what a reader may see.
import type { CommentStore, StoredComment } from "./store";

/** Displayed nesting stops here: a reply to a comment on this level is stored on the same level (Reddit's rule). */
export const MAX_DEPTH = 4;

export type ReplyRefusal = "not_found" | "target_removed";
export type ReplyPlan = { ok: true; parentId: number; replyToId: number } | { ok: false; reason: ReplyRefusal };

/** 1 for a top-level comment. Guards against a cycle (never expected: parent ids always point at older rows). */
export function depthOf(byId: Map<number, StoredComment>, c: StoredComment): number {
  let depth = 1;
  let cur: StoredComment | undefined = c;
  while (cur?.parentId != null && depth <= MAX_DEPTH + 1) {
    cur = byId.get(cur.parentId);
    if (cur) depth += 1;
  }
  return depth;
}

/**
 * Where a reply to `replyToId` goes. `all` = every comment of this mode + slug, any status. The target must exist on
 * this item and be visible (no new replies to a removed comment). A target on level 4 gives its own parent, so the
 * reply stays on level 4; `replyToId` always names the comment actually answered.
 */
export function planReply(all: StoredComment[], mode: string, slug: string, replyToId: number): ReplyPlan {
  const byId = new Map(all.map((c) => [c.id, c]));
  const target = byId.get(replyToId);
  if (!target || target.mode !== mode || target.postSlug !== slug) return { ok: false, reason: "not_found" };
  if (target.status !== "visible") return { ok: false, reason: "target_removed" };
  const flatten = depthOf(byId, target) >= MAX_DEPTH && target.parentId != null;
  return { ok: true, parentId: flatten ? (target.parentId as number) : target.id, replyToId: target.id };
}

/**
 * What a reader may see: every visible comment, plus a removed or deleted one only while a visible reply still hangs
 * under it (it keeps its place so the reply has an anchor). A removed comment with no visible reply is dropped.
 */
export function readerThread(all: StoredComment[]): StoredComment[] {
  const byId = new Map(all.map((c) => [c.id, c]));
  const keep = new Set<number>();
  for (const c of all) {
    if (c.status !== "visible") continue;
    let cur: StoredComment | undefined = c;
    for (let i = 0; cur && !keep.has(cur.id) && i <= MAX_DEPTH + 1; i++) {
      keep.add(cur.id);
      cur = cur.parentId != null ? byId.get(cur.parentId) : undefined;
    }
  }
  return all.filter((c) => keep.has(c.id));
}

/**
 * The reply target and its ancestors (at most MAX_DEPTH + 1 rows), fetched by id, so reply planning never depends on
 * the display cap of listAll. Feed the result to planReply.
 */
export async function loadReplyChain(store: Pick<CommentStore, "findById">, replyToId: number): Promise<StoredComment[]> {
  const chain: StoredComment[] = [];
  let id: number | null = replyToId;
  for (let i = 0; id != null && i <= MAX_DEPTH + 1; i++) {
    const c: StoredComment | null = await store.findById(id);
    if (!c) break;
    chain.push(c);
    id = c.parentId;
  }
  return chain;
}
