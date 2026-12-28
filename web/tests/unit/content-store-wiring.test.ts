// Step 3 wiring: which store is selected, who may edit, the buffered store, and one admin save = one commit.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBufferedStore } from "@/lib/content-store/buffered";
import { commitUrl, getContentStore, githubStoreConfig } from "@/lib/content-store";
import { checkPath, ContentStoreError, type Change, type CommitResult, type ContentStore } from "@/lib/content-store/types";

const TOKEN = "ghp_FAKE_TOKEN_do_not_leak_123";

/** An in-memory store that counts commits (the "inner" of a buffered store). */
function memory(initial: Record<string, string> = {}) {
  const files = new Map(Object.entries(initial));
  const commits: Array<{ changes: Change[]; message: string }> = [];
  const store: ContentStore = {
    transactional: true, // stands in for the GitHub store
    async read(p: string, enc?: "utf8") {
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

describe("store selection", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("E2E_STUB", "");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("CONTENT_GITHUB_TOKEN", "");
    vi.stubEnv("CONTENT_GITHUB_REPO", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("githubStoreConfig needs the token, a valid owner/name repo AND VERCEL", () => {
    expect(githubStoreConfig()).toBeNull();
    vi.stubEnv("CONTENT_GITHUB_TOKEN", TOKEN);
    vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
    expect(githubStoreConfig()).toBeNull(); // not on Vercel
    vi.stubEnv("VERCEL", "1");
    expect(githubStoreConfig()).toEqual({ token: TOKEN, repo: "yodem/yotam-site" });
    for (const bad of ["yotam-site", "a/b/c", "../x", "a b/c", "/c", "a/"]) {
      vi.stubEnv("CONTENT_GITHUB_REPO", bad);
      expect(githubStoreConfig()).toBeNull();
    }
    vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
    vi.stubEnv("CONTENT_GITHUB_TOKEN", "");
    expect(githubStoreConfig()).toBeNull();
  });

  it("isEditorEnabled and isTopicsWritable: off on Vercel without the token, on with it, off with it off Vercel", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { isEditorEnabled } = await import("@/lib/editor");
    const { isTopicsWritable } = await import("@/lib/topics/store");
    vi.stubEnv("VERCEL", "1");
    expect(isEditorEnabled()).toBe(false);
    expect(isTopicsWritable()).toBe(false);
    vi.stubEnv("CONTENT_GITHUB_TOKEN", TOKEN);
    expect(isEditorEnabled()).toBe(false); // repo missing
    vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
    expect(isEditorEnabled()).toBe(true);
    expect(isTopicsWritable()).toBe(true);
    vi.stubEnv("VERCEL", "");
    expect(isEditorEnabled()).toBe(false); // token but not on Vercel (production build run elsewhere)
    expect(isTopicsWritable()).toBe(false);
  });

  it("getContentStore commits through the GitHub API only when configured", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      urls.push(`${init.method ?? "GET"} ${url}`);
      const j = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } });
      if (url.endsWith("/git/ref/heads/main")) return j({ object: { sha: "h" } });
      if (url.endsWith("/git/commits/h")) return j({ tree: { sha: "t" } });
      if (url.endsWith("/git/blobs")) return j({ sha: "b" });
      if (url.endsWith("/git/trees")) return j({ sha: "t2" });
      if (url.endsWith("/git/commits")) return j({ sha: "c".repeat(40) });
      return j({});
    });
    // Not configured: the local store (a bad path proves nothing was sent anywhere).
    await expect(getContentStore().commit([{ path: "nope/x", content: "y" }], "m")).rejects.toBeInstanceOf(ContentStoreError);
    expect(urls).toEqual([]);
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("CONTENT_GITHUB_TOKEN", TOKEN);
    vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
    const r = await getContentStore().commit([{ path: "web/content/a.md", content: "y" }], "m");
    expect(r.commit?.sha).toBe("c".repeat(40));
    expect(urls.every((u) => u.includes("api.github.com/repos/yodem/yotam-site/"))).toBe(true);
    expect(urls.some((u) => u.startsWith("PATCH") && u.endsWith("/git/refs/heads/main"))).toBe(true);
  });

  it("commitUrl only accepts a 40-hex sha and a valid repo", () => {
    vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
    expect(commitUrl("a".repeat(40))).toBe(`https://github.com/yodem/yotam-site/commit/${"a".repeat(40)}`);
    expect(commitUrl("abc")).toBeNull();
    expect(commitUrl("A".repeat(40))).toBeNull();
    expect(commitUrl(undefined)).toBeNull();
    vi.stubEnv("CONTENT_GITHUB_REPO", "nope");
    expect(commitUrl("a".repeat(40))).toBeNull();
  });
});

describe("buffered store", () => {
  it("reads, exists and list see pending writes and deletes over the inner store", async () => {
    const { store: inner, commits } = memory({ "web/content/d/a.md": "A", "web/content/d/b.md": "B" });
    const s = createBufferedStore(inner);
    await s.commit([{ path: "web/content/d/c.md", content: "C" }, { path: "web/content/d/a.md", content: "A2" }, { path: "web/content/d/b.md", content: null }], "ignored");
    expect(await s.read("web/content/d/a.md", "utf8")).toBe("A2");
    expect(await s.read("web/content/d/c.md")).toEqual(Buffer.from("C"));
    expect(await s.read("web/content/d/b.md", "utf8")).toBeNull();
    expect(await s.exists("web/content/d/b.md")).toBe(false);
    expect(await s.exists("web/content/d/c.md")).toBe(true);
    expect(await s.list("web/content/d")).toEqual(["a.md", "c.md"]);
    expect(await inner.read("web/content/d/b.md", "utf8")).toBe("B"); // the inner store is untouched until flush
    expect(commits).toHaveLength(0);
  });

  it("flush sends everything as ONE inner commit (last write per path wins, first-seen order), then nothing is pending", async () => {
    const { store: inner, commits } = memory();
    const s = createBufferedStore(inner);
    expect(await s.commit([{ path: "web/content/x.md", content: "1" }], "step")).toEqual({});
    await s.commit([{ path: "web/content/y.md", content: "y" }], "step");
    await s.commit([{ path: "web/content/x.md", content: "2" }], "step");
    const r = await s.flush("content(admin): edit a/b");
    expect(commits).toHaveLength(1);
    expect(commits[0].message).toBe("content(admin): edit a/b");
    expect(commits[0].changes).toEqual([{ path: "web/content/x.md", content: "2" }, { path: "web/content/y.md", content: "y" }]);
    expect(r.commit?.sha).toBe("a".repeat(40));
    expect(await s.flush("again")).toEqual({});
    expect(commits).toHaveLength(1);
  });

  it("an empty flush makes no inner commit", async () => {
    const { store: inner, commits } = memory();
    expect(await createBufferedStore(inner).flush("m")).toEqual({});
    expect(commits).toHaveLength(0);
  });

  it("a bad path is rejected at commit() time and nothing is recorded", async () => {
    const { store: inner, commits } = memory();
    const s = createBufferedStore(inner);
    await expect(s.commit([{ path: "web/content/ok.md", content: "1" }, { path: "../etc/passwd", content: "x" }], "m")).rejects.toMatchObject({ code: "path" });
    await s.flush("m");
    expect(commits).toHaveLength(0);
  });

  it("a failing inner commit rejects the flush with its error", async () => {
    const { store: inner } = memory();
    inner.commit = async () => {
      throw new ContentStoreError("conflict", "moved");
    };
    const s = createBufferedStore(inner);
    await s.commit([{ path: "web/content/a.md", content: "1" }], "m");
    await expect(s.flush("m")).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("one admin save = one commit", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("a publish with a cover and a source note, through a buffered store, is exactly ONE inner commit", async () => {
    vi.stubEnv("E2E_STUB", "1");
    const { saveEntry } = await import("@/lib/cms/editor/save");
    const { newDraft } = await import("@/lib/cms/editor/templates");
    const { resolveCollection } = await import("@/lib/cms/editor/registry");
    const { flushStore } = await import("@/lib/cms/editor/flush");
    const resolved = resolveCollection("philosopher-posts");
    if (resolved.kind !== "items") throw new Error("collection");
    const { store: inner, commits } = memory({ "web/scripts/images/proposed/wiring-test/cover.webp": "IMG" });
    const store = createBufferedStore(inner);
    const draft = {
      ...newDraft("philosopher", "post", "2026-10-25"),
      slug: "wiring-test",
      title: "בדיקת חיווט",
      category: "פילוסופיה",
      status: "published" as const,
      coverSrc: "/media/wiring-test/cover.webp",
      coverAlt: "תיאור",
      sourceNote: "הערת מקור",
    };
    const result = await saveEntry(draft, "create", resolved.collection, [], { revalidate: () => {}, patterns: [], store });
    expect(result).toMatchObject({ ok: true, status: "published", cover: "promoted", extras: "ok" });
    expect(commits).toHaveLength(0); // nothing is sent until the route flushes
    const flushed = await flushStore(store, "content(admin): create philosopher/wiring-test");
    expect(flushed).toEqual({ ok: true, commit: { sha: "a".repeat(40), url: `https://github.com/o/r/commit/${"a".repeat(40)}` } });
    expect(commits).toHaveLength(1);
    expect(commits[0].changes.map((c) => c.path).sort()).toEqual(["web/content/items/philosopher/wiring-test.md", "web/public/media/wiring-test/cover.webp"]);
    const item = String(commits[0].changes.find((c) => c.path.endsWith(".md"))!.content);
    expect(item).toContain("הערת מקור"); // the extras patch saw the item saved in the same action
    expect(item).toContain("/media/wiring-test/cover.webp");
  });

  it("flushStore maps a conflict to 409 and anything else to 500, with no message", async () => {
    const { flushStore } = await import("@/lib/cms/editor/flush");
    const mk = (err: unknown) => {
      const { store: inner } = memory();
      inner.commit = async () => {
        throw err;
      };
      const s = createBufferedStore(inner);
      return s.commit([{ path: "web/content/a.md", content: "1" }], "m").then(() => flushStore(s, "m"));
    };
    expect(await mk(new ContentStoreError("conflict", "secret detail"))).toEqual({ ok: false, error: "conflict", status: 409 });
    expect(await mk(new ContentStoreError("io", "github x 500"))).toEqual({ ok: false, error: "write", status: 500 });
    expect(await mk(new Error("boom"))).toEqual({ ok: false, error: "write", status: 500 });
  });
});
