// Bulk actions on a collection list (G23): publish, unpublish, trash (soft delete), set category, set series.
// The route (app/api/admin/cms/bulk) authorises (allowlist + Origin + CSRF); this module validates and writes.
//
// - Input is a strict allowlist (BulkInput); the action must be one the collection offers (COLLECTIONS[].bulk).
// - Every id is checked before anything is written: a bad id, a missing file or a label from another mode refuses
//   the whole batch, so a batch never half-applies a mistake. Per-entry outcomes are reported back.
// - Covers follow lib/editor.ts: unpublish and trash withdraw the public cover BEFORE the file changes (a failure
//   leaves the item untouched); publish promotes it after the write.
// - Publish runs the safety gate (scripts/safety-patterns.txt) on what would go live; a match keeps that item a
//   draft. CV facts with check flags (G25) are never bulk-published: each is published alone (`checked`), after a check.
// - Trash moves the file to content/trash/<mode>/<slug>.md, outside content/items, so no loader ever reads it.
// - Reads and writes go through the ContentStore (on Vercel: the branch head, never the deployed files, which can be a
//   deploy behind) and are serialised (one admin, one process), like topics/store.ts. `deps.finish` runs inside the
//   same turn, so the route's flush (the one commit) cannot interleave with the next batch.
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { contentDir } from "@/lib/content";
import { getContentStore, itemPath, type ContentStore } from "@/lib/content-store";
import { syncCover, type CoverDirs } from "@/lib/editor";
import { ContentItem, MODES, type Mode } from "@/lib/schema";
import { BULK_ACTIONS, getCollection, inCollection, isCollectionKey, type BulkAction, type Collection } from "./collections";
import { readLabels } from "./rows";
import { checkSafety, loadPatterns, nameText } from "./safety";
import { cvFactHeld } from "./schemas";

const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const MAX_BULK = 200;

export const BulkInput = z
  .object({
    collection: z.string().refine(isCollectionKey, "unknown collection"),
    action: z.enum(BULK_ACTIONS),
    ids: z.array(z.string().min(1).max(200)).min(1).max(MAX_BULK),
    /** setCategory: a labels.json category slug. */
    category: z.string().regex(SLUG).optional(),
    /** setSeries: a labels.json series slug, or "" to take the items out of their series. */
    series: z.union([z.string().regex(SLUG), z.literal("")]).optional(),
    /** CV only, one fact at a time: Yotam has checked a flagged fact and publishes it (G25 "one click"). */
    checked: z.literal(true).optional(),
  })
  .strict();
export type BulkInput = z.infer<typeof BulkInput>;

export type Outcome =
  | "updated"
  | "unchanged"
  | "trashed"
  | "blocked-safety"
  | "held-flags"
  | "cover-failed"
  | "write-failed";

export type BulkResult =
  | { ok: true; results: Array<{ id: string; outcome: Outcome; detail?: string }>; changed: boolean }
  | { ok: false; error: "invalid" | "action-not-allowed" | "unknown-id" | "label-mode" | "unknown-label"; ids?: string[] };

const CV_PATH = "web/content/cv-facts.json";

export const trashDir = (): string => path.join(contentDir(), "trash");

const today = () => new Date().toISOString().slice(0, 10);

/** Store reads for many files, a few at a time (on GitHub each one is a request). Results keep the input order. */
async function inBatches<T, R>(xs: readonly T[], fn: (x: T) => Promise<R>, size = 8): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < xs.length; i += size) out.push(...(await Promise.all(xs.slice(i, i + size).map(fn))));
  return out;
}

let queue: Promise<unknown> = Promise.resolve();
/** Serialises read-modify-write batches so two quick submits cannot interleave. */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export interface BulkDeps {
  coverDirs?: CoverDirs;
  store?: ContentStore;
  /** Runs right after the batch, still inside the serialised turn (the route flushes its one commit here). */
  finish?: (result: BulkResult) => Promise<void>;
}

/** Validates and applies one bulk request. */
export async function runBulk(input: unknown, deps: BulkDeps = {}): Promise<BulkResult> {
  const parsed = BulkInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const req = parsed.data;
  const c = getCollection(req.collection)!;
  if (!c.bulk.includes(req.action)) return { ok: false, error: "action-not-allowed" };
  if (req.action === "setCategory" && !req.category) return { ok: false, error: "invalid" };
  if (req.action === "setSeries" && req.series === undefined) return { ok: false, error: "invalid" };
  const ids = [...new Set(req.ids)];
  // Test cover dirs redirect the local store's media and staging roots, as syncCover's own default does.
  const store = deps.store ?? getContentStore(deps.coverDirs ? { media: deps.coverDirs.publicMediaDir, staging: deps.coverDirs.stagingDir } : {});
  return serial(async () => {
    const result: BulkResult =
      c.source === "cv"
        ? await bulkCv(req.action, ids, req.checked === true && ids.length === 1, store)
        : c.source === "items"
          ? await bulkItems(c, req, ids, { ...deps, store })
          : { ok: false, error: "action-not-allowed" };
    await deps.finish?.(result);
    return result;
  });
}

// ---- items ----

interface Loaded {
  id: string;
  mode: Mode;
  slug: string;
  /** The ContentStore path of the file. */
  rel: string;
  data: Record<string, unknown>;
  body: string;
}

async function loadItem(store: ContentStore, c: Collection, id: string): Promise<Loaded | null> {
  const m = /^([a-z]+)\/([a-z0-9][a-z0-9-]{0,80})$/.exec(id);
  if (!m || !(MODES as readonly string[]).includes(m[1])) return null;
  const mode = m[1] as Mode;
  const slug = m[2];
  if (!SLUG.test(slug)) return null;
  const rel = itemPath(mode, slug);
  const text = await store.read(rel, "utf8");
  if (text === null) return null;
  const { data, content } = matter(text, {}); // options: bypass gray-matter's cache
  const ok = ContentItem.safeParse(data);
  if (!ok.success || ok.data.mode !== mode || !inCollection(c, ok.data)) return null;
  return { id, mode, slug, rel, data: { ...data }, body: content };
}

async function bulkItems(c: Collection, req: BulkInput, ids: string[], deps: BulkDeps & { store: ContentStore }): Promise<BulkResult> {
  const store = deps.store;
  const loaded: Loaded[] = [];
  const bad: string[] = [];
  const found = await inBatches(ids, (id) => loadItem(store, c, id));
  ids.forEach((id, i) => {
    const l = found[i];
    if (l) loaded.push(l);
    else bad.push(id);
  });
  if (bad.length) return { ok: false, error: "unknown-id", ids: bad };

  // Labels: the category must allow every item's mode; the series must belong to the items' mode.
  let nextOrder = 0;
  if (req.action === "setCategory" || (req.action === "setSeries" && req.series)) {
    const labels = readLabels();
    if (req.action === "setCategory") {
      const cat = labels.categories[req.category!];
      if (!cat) return { ok: false, error: "unknown-label" };
      const off = loaded.filter((l) => !cat.modes.includes(l.mode)).map((l) => l.id);
      if (off.length) return { ok: false, error: "label-mode", ids: off };
    } else {
      const ser = labels.series[req.series!];
      if (!ser) return { ok: false, error: "unknown-label" };
      const off = loaded.filter((l) => l.mode !== ser.mode).map((l) => l.id);
      if (off.length) return { ok: false, error: "label-mode", ids: off };
      // New members join at the end of the series, in the order they were selected.
      const dir = `web/content/items/${ser.mode}`;
      const texts = await inBatches((await store.list(dir)).filter((x) => x.endsWith(".md")), (f) => store.read(`${dir}/${f}`, "utf8"));
      for (const text of texts) {
        if (text === null) continue;
        const s = (matter(text, {}).data as { series?: { slug?: string; order?: number } }).series;
        const order = s?.slug === req.series ? s?.order : undefined;
        if (typeof order === "number") nextOrder = Math.max(nextOrder, order);
      }
    }
  }

  const patterns = req.action === "publish" ? loadPatterns() : null;
  const results: Array<{ id: string; outcome: Outcome; detail?: string }> = [];
  let changed = false;
  for (const l of loaded) {
    const status = String(l.data.status);
    try {
      if (req.action === "trash") {
        try {
          await syncCover({ slug: l.slug, status: "draft" }, deps.coverDirs, deps.store);
        } catch {
          results.push({ id: l.id, outcome: "cover-failed" });
          continue;
        }
        let dest = `web/content/trash/${l.mode}/${l.slug}.md`;
        if (await store.exists(dest)) dest = `web/content/trash/${l.mode}/${l.slug}.${Date.now().toString(36)}.md`;
        const bytes = await store.read(l.rel);
        if (!bytes) throw new Error("item vanished");
        await store.commit([{ path: dest, content: bytes }, { path: l.rel, content: null }], `content(admin): trash ${l.id}`); // a move
        results.push({ id: l.id, outcome: "trashed" });
        changed = true;
        continue;
      }
      const next: Record<string, unknown> = { ...l.data };
      if (req.action === "publish") {
        if (status === "published") {
          results.push({ id: l.id, outcome: "unchanged" });
          continue;
        }
        const series = (next.series as { slug?: unknown } | undefined)?.slug;
        const live = [nameText(l.slug), typeof series === "string" ? nameText(series) : "", next.title, next.summary, next.abstract, next.category, ...(Array.isArray(next.tags) ? next.tags : []), l.body].join("\n");
        const verdict = checkSafety(live, patterns);
        if (!verdict.ok) {
          results.push({ id: l.id, outcome: "blocked-safety", detail: verdict.pattern });
          continue;
        }
        next.status = "published";
      } else if (req.action === "unpublish") {
        if (status === "draft") {
          results.push({ id: l.id, outcome: "unchanged" });
          continue;
        }
        try {
          await syncCover({ slug: l.slug, status: "draft" }, deps.coverDirs, deps.store);
        } catch {
          results.push({ id: l.id, outcome: "cover-failed" });
          continue;
        }
        next.status = "draft";
      } else if (req.action === "setCategory") {
        if (next.category === req.category) {
          results.push({ id: l.id, outcome: "unchanged" });
          continue;
        }
        next.category = req.category;
      } else if (req.action === "setSeries") {
        const cur = next.series as { slug?: string } | undefined;
        if (!req.series) {
          if (!cur) {
            results.push({ id: l.id, outcome: "unchanged" });
            continue;
          }
          delete next.series;
        } else {
          if (cur?.slug === req.series) {
            results.push({ id: l.id, outcome: "unchanged" });
            continue;
          }
          next.series = { slug: req.series, order: ++nextOrder };
        }
      }
      next.updatedAt = today();
      if (!ContentItem.safeParse(next).success) {
        results.push({ id: l.id, outcome: "write-failed", detail: "schema" });
        continue;
      }
      await store.commit([{ path: l.rel, content: matter.stringify(l.body, next) }], `content(admin): ${req.action} ${l.id}`);
      changed = true;
      if (req.action === "publish") {
        try {
          await syncCover({ slug: l.slug, status: "published" }, deps.coverDirs, deps.store);
        } catch {
          results.push({ id: l.id, outcome: "updated", detail: "cover-not-promoted" });
          continue;
        }
      }
      results.push({ id: l.id, outcome: "updated" });
    } catch {
      results.push({ id: l.id, outcome: "write-failed" });
    }
  }
  return { ok: true, results, changed };
}

// ---- CV facts ----

async function bulkCv(action: BulkAction, ids: string[], checked: boolean, store: ContentStore): Promise<BulkResult> {
  if (action !== "publish" && action !== "unpublish") return { ok: false, error: "action-not-allowed" };
  const text = await store.read(CV_PATH, "utf8");
  if (text === null) return { ok: false, error: "unknown-id", ids };
  const raw = JSON.parse(text) as { facts?: Array<Record<string, unknown>> } & Record<string, unknown>;
  const facts = raw.facts ?? [];
  const byId = new Map(facts.map((f) => [String(f.id), f]));
  const bad = ids.filter((id) => !byId.has(id));
  if (bad.length) return { ok: false, error: "unknown-id", ids: bad };
  const want = action === "publish" ? "published" : "draft";
  const results: Array<{ id: string; outcome: Outcome; detail?: string }> = [];
  let changed = false;
  for (const id of ids) {
    const f = byId.get(id)!;
    const flags = Array.isArray(f.flags) ? f.flags.map(String) : [];
    if (f.status === want) results.push({ id, outcome: "unchanged" });
    else if (action === "publish" && cvFactHeld(flags) && !checked) results.push({ id, outcome: "held-flags", detail: flags.join(", ") });
    else {
      f.status = want;
      changed = true;
      results.push({ id, outcome: "updated" });
    }
  }
  if (changed) await store.commit([{ path: CV_PATH, content: JSON.stringify(raw, null, 2) + "\n" }], `content(admin): ${action} cv facts`);
  return { ok: true, results, changed };
}
