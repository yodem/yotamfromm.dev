// Review round 1 (live editing): every admin action is pinned to one branch head and reads only through its store,
// never the deployed files; a change that landed meanwhile on a touched file is a conflict, never overwritten; GitHub
// requests time out with sanitized errors; the local store keeps its write-as-you-go behaviour.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBufferedStore } from "@/lib/content-store/buffered";
import { createGitHubStore } from "@/lib/content-store/github";
import { createLocalStore } from "@/lib/content-store/local";
import { checkPath, ContentStoreError, type Change, type CommitResult, type ContentStore } from "@/lib/content-store/types";
vi.setConfig({ testTimeout: 30_000 });

const TOKEN = "ghp_FAKE_TOKEN_do_not_leak_123";
const API = "https://api.github.com/repos/o/r";

// ---- a fake GitHub whose branch can move between calls ----

type Req = { method: string; url: string; body: any };
const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const rawRes = (body: string) => new Response(body, { status: 200, headers: { "content-type": "application/vnd.github.raw; charset=utf-8" } });

function github(opts: { compare?: (from: string, to: string) => Response; onRead?: (req: Req) => void } = {}) {
  const state = { head: "head1", patches: 0 };
  const calls: Req[] = [];
  let n = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const req: Req = { method: init.method ?? "GET", url, body: init.body ? JSON.parse(init.body as string) : undefined };
    calls.push(req);
    const p = url.slice(API.length);
    if (p === "/git/ref/heads/main") return jsonRes({ object: { sha: state.head } });
    const commit = /^\/git\/commits\/(\w+)$/.exec(p);
    if (commit) return jsonRes({ tree: { sha: `tree-of-${commit[1]}` } });
    if (p.startsWith("/contents/")) {
      opts.onRead?.(req);
      return rawRes("---\ntitle: x\n---\nbody\n");
    }
    if (p === "/git/blobs") return jsonRes({ sha: `blob${++n}` }, 201);
    if (p === "/git/trees") return jsonRes({ sha: `tree${++n}` }, 201);
    if (p === "/git/commits") return jsonRes({ sha: `commit${++n}` }, 201);
    if (p === "/git/refs/heads/main" && req.method === "PATCH") {
      state.patches++;
      // A fast-forward only from the current head, like GitHub with force: false.
      const parent = calls.filter((c) => c.method === "POST" && c.url.endsWith("/git/commits")).at(-1)!.body.parents[0];
      if (parent !== state.head) return jsonRes({ message: "Update is not a fast forward" }, 422);
      state.head = req.body.sha;
      return jsonRes({});
    }
    const cmp = /^\/compare\/(\w+)\.\.\.(\w+)$/.exec(p);
    if (cmp) return opts.compare ? opts.compare(cmp[1], cmp[2]) : jsonRes({ status: "ahead", files: [] });
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
  return { state, calls, store: createGitHubStore({ token: TOKEN, repo: "o/r", fetch: fetchImpl }) };
}
const commitPosts = (calls: Req[]) => calls.filter((c) => c.method === "POST" && c.url.endsWith("/git/commits"));

describe("optimistic locking: one action is pinned to the head it first read", () => {
  it("a file this action read and changes was changed on the branch meanwhile → conflict, nothing overwritten", async () => {
    const { state, calls, store } = github({ compare: () => jsonRes({ status: "ahead", files: [{ filename: "web/content/items/philosopher/a.md" }] }) });
    await store.read("web/content/items/philosopher/a.md", "utf8"); // pins head1
    state.head = "other"; // someone else's commit lands before this action commits
    const err = await store.commit([{ path: "web/content/items/philosopher/a.md", content: "mine" }], "m").catch((e) => e);
    expect(err).toBeInstanceOf(ContentStoreError);
    expect(err.code).toBe("conflict");
    expect(commitPosts(calls).map((c) => c.body.parents)).toEqual([["head1"]]); // built on what was read, not on "other"
    expect(state.head).toBe("other"); // the other commit stays
    expect(state.patches).toBe(1);
  });

  it("only untouched files changed meanwhile → rebuilt on the new head automatically", async () => {
    const { state, calls, store } = github({ compare: () => jsonRes({ status: "ahead", files: [{ filename: "web/content/topics.yaml" }] }) });
    await store.read("web/content/items/philosopher/a.md", "utf8");
    state.head = "other";
    const r = await store.commit([{ path: "web/content/items/philosopher/a.md", content: "mine" }], "m");
    expect(r.commit?.sha).toBe(state.head);
    expect(commitPosts(calls).map((c) => c.body.parents)).toEqual([["head1"], ["other"]]);
    expect(calls.some((c) => c.url === `${API}/compare/head1...other`)).toBe(true);
  });

  it("a renamed-away file counts as touched", async () => {
    const { state, store } = github({ compare: () => jsonRes({ status: "ahead", files: [{ filename: "web/content/x.md", previous_filename: "web/content/a.md" }] }) });
    await store.read("web/content/a.md");
    state.head = "other";
    await expect(store.commit([{ path: "web/content/a.md", content: "x" }], "m")).rejects.toMatchObject({ code: "conflict" });
  });

  it("a diverged or truncated comparison is a conflict (never guessed safe)", async () => {
    for (const body of [{ status: "diverged", files: [] }, { status: "ahead", files: Array.from({ length: 300 }, (_, i) => ({ filename: `f${i}` })) }, { status: "ahead" }]) {
      const { state, store } = github({ compare: () => jsonRes(body) });
      await store.read("web/content/a.md");
      state.head = "other";
      await expect(store.commit([{ path: "web/content/a.md", content: "x" }], "m")).rejects.toMatchObject({ code: "conflict" });
    }
  });

  it("every read of the action is at the pinned sha, even after the branch moves", async () => {
    const refs: string[] = [];
    const { state, store } = github({ onRead: (r) => refs.push(new URL(r.url).searchParams.get("ref")!) });
    await store.read("web/content/a.md");
    state.head = "other";
    await store.read("web/content/b.md");
    await store.exists("web/content/c.md");
    expect(refs).toEqual(["head1", "head1", "head1"]);
  });

  it("after its own commit, the action reads at that commit", async () => {
    const refs: string[] = [];
    const { state, store } = github({ onRead: (r) => refs.push(new URL(r.url).searchParams.get("ref")!) });
    await store.commit([{ path: "web/content/a.md", content: "x" }], "m");
    await store.read("web/content/a.md");
    expect(refs).toEqual([state.head]);
  });
});

// ---- timeouts ----

/** A fetch that waits `ms` (or forever) and honours the abort signal, like undici. */
function slowFetch(ms: number | null, body?: "stall") {
  return (async (_url: string, init: RequestInit = {}) => {
    const signal = init.signal!;
    if (body === "stall") {
      const stream = new ReadableStream({
        start(c) {
          signal.addEventListener("abort", () => c.error(signal.reason));
        },
      });
      return new Response(stream, { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Promise<Response>((resolve, reject) => {
      if (ms !== null) setTimeout(() => resolve(jsonRes({ object: { sha: "h" }, tree: { sha: "t" }, sha: "s" })), ms);
      signal.addEventListener("abort", () => reject(new Error(`aborted, Bearer ${TOKEN}`)));
    });
  }) as unknown as typeof fetch;
}
const noToken = (e: Error) => expect(`${e.message}\n${e.stack}\n${String(e.cause ?? "")}`).not.toContain(TOKEN);

describe("timeouts: every request and the whole action", () => {
  it("a request that never answers → sanitized io timeout", async () => {
    const store = createGitHubStore({ token: TOKEN, repo: "o/r", fetch: slowFetch(null), requestTimeoutMs: 30 });
    const err = await store.read("web/content/a.md").catch((e) => e);
    expect(err).toBeInstanceOf(ContentStoreError);
    expect(err).toMatchObject({ code: "io", message: "github get ref timeout" });
    noToken(err);
  });

  it("a body that stalls is covered by the same timeout", async () => {
    const store = createGitHubStore({ token: TOKEN, repo: "o/r", fetch: slowFetch(0, "stall"), requestTimeoutMs: 30 });
    const err = await store.read("web/content/a.md").catch((e) => e);
    expect(err).toMatchObject({ code: "io", message: "github get ref timeout" });
    noToken(err);
  });

  it("many quick requests still stop at the action deadline", async () => {
    const store = createGitHubStore({ token: TOKEN, repo: "o/r", fetch: slowFetch(25), requestTimeoutMs: 1_000, actionTimeoutMs: 60 });
    const err = await store.commit([{ path: "web/content/a.md", content: "x" }], "m").catch((e) => e);
    expect(err).toBeInstanceOf(ContentStoreError);
    expect(err.code).toBe("io");
    expect(err.message).toMatch(/ timeout$/);
    noToken(err);
  });

  it("a malformed 2xx body is an io error, not a raw SyntaxError", async () => {
    const bad = (async () => new Response("<html>", { status: 200, headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
    const store = createGitHubStore({ token: TOKEN, repo: "o/r", fetch: bad });
    await expect(store.read("web/content/a.md")).rejects.toMatchObject({ code: "io", message: "github get ref bad response" });
  });
});

// ---- store-backed admin actions (the deployed files are a deploy behind) ----

/** An in-memory transactional store standing in for the branch head. */
function memory(initial: Record<string, string> = {}, log?: string[]) {
  const files = new Map(Object.entries(initial));
  const commits: Array<{ changes: Change[]; message: string }> = [];
  const store: ContentStore = {
    transactional: true,
    async read(p: string, enc?: "utf8") {
      log?.push(`read:${p}`);
      const v = files.get(checkPath(p));
      if (v === undefined) return null;
      return (enc ? v : Buffer.from(v)) as never;
    },
    async exists(p) {
      return files.has(checkPath(p));
    },
    async list(dir) {
      const d = checkPath(dir);
      return [...files.keys()].filter((k) => k.startsWith(`${d}/`) && !k.slice(d.length + 1).includes("/")).map((k) => k.slice(d.length + 1)).sort();
    },
    async commit(changes, message): Promise<CommitResult> {
      commits.push({ changes: [...changes], message });
      for (const c of changes) {
        if (c.content === null) files.delete(c.path);
        else files.set(c.path, c.content.toString());
      }
      return { commit: { sha: "a".repeat(40), url: `https://github.com/o/r/commit/${"a".repeat(40)}` } };
    },
  };
  return { store, commits, files };
}

const itemText = (fields: Record<string, unknown>, body: string) =>
  matter.stringify(`${body}\n`, {
    mode: "philosopher",
    type: "post",
    title: "כותרת",
    summary: "",
    category: "kabbalah",
    tags: [],
    lang: "he",
    status: "draft",
    publishedAt: "2026-09-01",
    ...fields,
  });

let dir: string;
beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "round1-"));
  fs.mkdirSync(path.join(dir, "items", "philosopher"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "labels.json"),
    JSON.stringify({
      version: 1,
      categories: { kabbalah: { he: "קבלה", modes: ["philosopher"] }, other: { he: "אחר", modes: ["philosopher"] } },
      series: { s1: { he: "סדרה", mode: "philosopher" } },
    }),
  );
  vi.stubEnv("CONTENT_DIR", dir);
  vi.stubEnv("COVER_STAGING_DIR", path.join(dir, "proposed"));
  vi.stubEnv("COVER_PUBLIC_DIR", path.join(dir, "public-media"));
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});
/** What the last deploy shipped (the bundle the loaders read). */
const deployed = (slug: string, text: string) => fs.writeFileSync(path.join(dir, "items", "philosopher", `${slug}.md`), text);

describe("bulk reads the action's store, never the deployed files", () => {
  it("a category change right after an edit keeps the edited body (store-backed read)", async () => {
    deployed("a", itemText({}, "old body"));
    const { store, commits } = memory({ "web/content/items/philosopher/a.md": itemText({}, "edited body") });
    const { runBulk } = await import("@/lib/cms/bulk");
    const r = await runBulk({ collection: "philosopher-posts", action: "setCategory", ids: ["philosopher/a"], category: "other" }, { store });
    expect(r).toMatchObject({ ok: true, results: [{ id: "philosopher/a", outcome: "updated" }] });
    const written = String(commits.at(-1)!.changes[0].content);
    expect(written).toContain("edited body");
    expect(written).not.toContain("old body");
    expect(matter(written).data.category).toBe("other");
  });

  it("an item saved but not yet deployed is found (not unknown-id), and series order counts store items", async () => {
    const { store, commits } = memory({
      "web/content/items/philosopher/new.md": itemText({}, "new"),
      "web/content/items/philosopher/old.md": itemText({ series: { slug: "s1", order: 7 } }, "old"),
    });
    const { runBulk } = await import("@/lib/cms/bulk");
    const r = await runBulk({ collection: "philosopher-posts", action: "setSeries", ids: ["philosopher/new"], series: "s1" }, { store });
    expect(r).toMatchObject({ ok: true, results: [{ outcome: "updated" }] });
    expect(matter(String(commits.at(-1)!.changes[0].content)).data.series).toEqual({ slug: "s1", order: 8 });
  });

  it("CV facts are read from the store: a deployed cv-facts.json never overwrites a newer one", async () => {
    fs.writeFileSync(path.join(dir, "cv-facts.json"), JSON.stringify({ facts: [{ id: "f1", status: "draft", flags: [] }] }));
    const { store, commits } = memory({
      "web/content/cv-facts.json": JSON.stringify({ facts: [{ id: "f1", status: "draft", flags: [] }, { id: "f2", status: "published", flags: [] }] }),
    });
    const { runBulk } = await import("@/lib/cms/bulk");
    const r = await runBulk({ collection: "cv", action: "publish", ids: ["f1"] }, { store });
    expect(r).toMatchObject({ ok: true, changed: true });
    const facts = JSON.parse(String(commits.at(-1)!.changes[0].content)).facts;
    expect(facts.map((f: { id: string; status: string }) => `${f.id}:${f.status}`)).toEqual(["f1:published", "f2:published"]);
  });

  it("finish (the route's flush) runs inside the serialised turn, before the next batch reads anything", async () => {
    const log: string[] = [];
    const { store } = memory({ "web/content/items/philosopher/a.md": itemText({}, "a"), "web/content/items/philosopher/b.md": itemText({}, "b") }, log);
    const { runBulk } = await import("@/lib/cms/bulk");
    const finish = (name: string) => async () => {
      log.push(`${name}:start`);
      await new Promise((r) => setTimeout(r, 30));
      log.push(`${name}:end`);
    };
    await Promise.all([
      runBulk({ collection: "philosopher-posts", action: "setCategory", ids: ["philosopher/a"], category: "other" }, { store, finish: finish("one") }),
      runBulk({ collection: "philosopher-posts", action: "setCategory", ids: ["philosopher/b"], category: "other" }, { store, finish: finish("two") }),
    ]);
    expect(log.indexOf("one:end")).toBeLessThan(log.indexOf("read:web/content/items/philosopher/b.md"));
    expect(log.indexOf("two:start")).toBeGreaterThan(log.indexOf("one:end"));
  });
});

describe("the editor loads entries from the store", () => {
  it("an entry saved but not yet deployed opens (no 'missing' after create)", async () => {
    const { store } = memory({ "web/content/items/philosopher/fresh.md": itemText({ title: "חדש" }, "גוף") });
    const { loadEdit } = await import("@/lib/cms/editor/load");
    const r = await loadEdit("philosopher-posts", "fresh", store);
    expect(r.kind).toBe("ok");
    if (r.kind === "ok") expect(r.data.initial.title).toBe("חדש");
  });

  it("an edited entry loads its branch-head fields, not the deployed ones", async () => {
    deployed("e", itemText({ title: "ישן" }, "old body"));
    const { store } = memory({ "web/content/items/philosopher/e.md": itemText({ title: "חדש" }, "edited body") });
    const { loadEdit } = await import("@/lib/cms/editor/load");
    const r = await loadEdit("philosopher-posts", "e", store);
    expect(r.kind === "ok" && [r.data.initial.title, r.data.initial.body.trim()]).toEqual(["חדש", "edited body"]);
  });
});

describe("saveEntry compares the extras with the action's copy", () => {
  it("a source note the deployed copy has but the branch head lacks is still written", async () => {
    deployed("n", itemText({ source: { kind: "manual", ref: "admin", note: "הערה" } }, "גוף"));
    const { store: inner, commits } = memory({ "web/content/items/philosopher/n.md": itemText({ source: { kind: "manual", ref: "admin" } }, "גוף") });
    const store = createBufferedStore(inner);
    const { saveEntry } = await import("@/lib/cms/editor/save");
    const { newDraft } = await import("@/lib/cms/editor/templates");
    const { resolveCollection } = await import("@/lib/cms/editor/registry");
    const resolved = resolveCollection("philosopher-posts");
    if (resolved.kind !== "items") throw new Error("collection");
    const draft = { ...newDraft("philosopher", "post", "2026-10-25"), slug: "n", title: "כותרת", category: "kabbalah", sourceNote: "הערה" };
    const r = await saveEntry(draft, "edit", resolved.collection, [], { revalidate: () => {}, patterns: [], store });
    expect(r).toMatchObject({ ok: true, extras: "ok" });
    await store.flush("m");
    expect(matter(String(commits.at(-1)!.changes.find((c) => c.path.endsWith("n.md"))!.content)).data.source).toMatchObject({ note: "הערה" });
  });
});

describe("local store: write as you go, as before", () => {
  it("a buffered store over the local one writes at once and flush does nothing", async () => {
    const local = createLocalStore(() => ({ content: path.join(dir, "c"), media: path.join(dir, "m"), staging: path.join(dir, "s") }));
    const s = createBufferedStore(local);
    await s.commit([{ path: "web/content/x.md", content: "x" }], "m");
    expect(fs.readFileSync(path.join(dir, "c", "x.md"), "utf8")).toBe("x");
    expect(await s.flush("m")).toEqual({});
  });

  it("a cover copy that fails after the item was written → item saved + cover warning (not 'nothing saved')", async () => {
    fs.mkdirSync(path.join(dir, "proposed", "cov"), { recursive: true });
    fs.writeFileSync(path.join(dir, "proposed", "cov", "cover.webp"), "IMG");
    fs.writeFileSync(path.join(dir, "public-media"), "not a folder"); // the public cover cannot be written
    const { getContentStore } = await import("@/lib/content-store");
    const { flushStore } = await import("@/lib/cms/editor/flush");
    const { saveEntry } = await import("@/lib/cms/editor/save");
    const { newDraft } = await import("@/lib/cms/editor/templates");
    const { resolveCollection } = await import("@/lib/cms/editor/registry");
    const resolved = resolveCollection("philosopher-posts");
    if (resolved.kind !== "items") throw new Error("collection");
    const store = createBufferedStore(getContentStore());
    const draft = { ...newDraft("philosopher", "post", "2026-10-25"), slug: "cov", title: "כותרת", category: "kabbalah", status: "published" as const, coverSrc: "/media/cov/cover.webp", coverAlt: "תיאור" };
    const r = await saveEntry(draft, "create", resolved.collection, [], { revalidate: () => {}, patterns: [], store });
    expect(r).toMatchObject({ ok: true, status: "published", cover: "failed" });
    expect(await flushStore(store, "m")).toEqual({ ok: true, commit: undefined });
    expect(fs.existsSync(path.join(dir, "items", "philosopher", "cov.md"))).toBe(true);
  });
});
