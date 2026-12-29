// Review round 2 (live editing): a stale form from a second device is a conflict (entry version), two local creates of
// one slug cannot both win (exclusive create), a decision built on a read that changed meanwhile is a conflict (read
// dependencies), and the legacy item route runs the public-safety gate before writing anything.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
import { createGitHubStore } from "@/lib/content-store/github";
import { createLocalStore } from "@/lib/content-store/local";
import { ContentStoreError } from "@/lib/content-store/types";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
const CSRF = makeCsrfToken(SECRET, ADMIN.user.uid);
const H = { host: "127.0.0.1:4400", origin: "http://127.0.0.1:4400" };
let dir: string;

const existing = `---
mode: philosopher
type: post
title: על הזמן
summary: ""
category: פילוסופיה
tags: [זמן]
lang: he
status: draft
publishedAt: "2026-09-01"
---
גוף.
`;
const itemFile = (slug: string) => path.join(dir, "content", "items", "philosopher", `${slug}.md`);
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "round2-"));
  fs.mkdirSync(path.join(dir, "content", "items", "philosopher"), { recursive: true });
  fs.writeFileSync(itemFile("al-hazman"), existing);
  vi.stubEnv("CONTENT_DIR", path.join(dir, "content"));
  vi.stubEnv("COVER_STAGING_DIR", path.join(dir, "staging"));
  vi.stubEnv("COVER_PUBLIC_DIR", path.join(dir, "public-media"));
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("AUTH_SECRET", "");
  session.current = ADMIN;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---- 1. stale form → conflict ----

const draft = {
  mode: "philosopher",
  type: "post",
  slug: "al-hazman",
  title: "על הזמן",
  summary: "תקציר",
  category: "פילוסופיה",
  seriesSlug: "",
  seriesOrder: "",
  tags: ["זמן"],
  status: "draft",
  publishedAt: "2026-09-01",
  comments: true,
  abstract: "",
  body: "גוף ממכשיר א.",
  coverSrc: "",
  coverAlt: "",
  coverPrompt: "",
  coverProvider: "manual",
  sourceNote: "",
};
async function saveEntry(body: Record<string, unknown>) {
  const { POST } = await import("../../src/app/api/admin/entries/route");
  return POST(
    new Request("http://127.0.0.1:4400/api/admin/entries/", { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ csrf: CSRF, collection: "philosopher-posts", ...body }) }),
  );
}

describe("entry versions: a save from a stale form is a conflict", () => {
  it("the editor loads the entry's version (sha-256 of the file), 'absent' for a new one", async () => {
    const { loadEdit, loadCreate } = await import("@/lib/cms/editor/load");
    const r = await loadEdit("philosopher-posts", "al-hazman");
    expect(r.kind === "ok" && r.data.version).toBe(sha(existing));
    const c = loadCreate("philosopher-posts", "post");
    expect(c.kind === "ok" && c.data.version).toBe("absent");
  });

  it("device A saves; device B's older form (old version) is refused and A's text stays", async () => {
    const loaded = sha(existing); // both devices opened the same version
    const a = await saveEntry({ intent: "edit", draft, version: loaded });
    expect(a.status).toBe(200);
    const aJson = await a.json();
    expect(aJson.version).toBe(sha(fs.readFileSync(itemFile("al-hazman"), "utf8"))); // the form's new version
    const b = await saveEntry({ intent: "edit", draft: { ...draft, body: "גוף ישן ממכשיר ב." }, version: loaded });
    expect(b.status).toBe(409);
    expect(await b.json()).toEqual({ error: "conflict" });
    expect(fs.readFileSync(itemFile("al-hazman"), "utf8")).toContain("גוף ממכשיר א.");
    // A keeps editing from the version its save returned.
    expect((await saveEntry({ intent: "edit", draft: { ...draft, body: "עוד שינוי" }, version: aJson.version })).status).toBe(200);
  });

  it("a new entry's form ('absent') conflicts when the file exists by now", async () => {
    const res = await saveEntry({ intent: "create", draft: { ...draft, slug: "al-hazman" }, version: "absent" });
    expect(res.status).toBe(409);
    expect(fs.readFileSync(itemFile("al-hazman"), "utf8")).toBe(existing);
  });

  it("a malformed version is refused; on the GitHub store a missing one is refused too", async () => {
    expect((await saveEntry({ intent: "edit", draft, version: "nope" })).status).toBe(400);
    const { checkVersion } = await import("@/lib/cms/editor/version");
    const store = createLocalStore();
    expect(await checkVersion(store, "philosopher", "al-hazman", undefined)).toBe("ok"); // local: older forms still work
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("CONTENT_GITHUB_TOKEN", "t");
    vi.stubEnv("CONTENT_GITHUB_REPO", "o/r");
    expect(await checkVersion(store, "philosopher", "al-hazman", undefined)).toBe("invalid");
  });

  it("the legacy item editor carries the version too: a stale form redirects with error=conflict, nothing written", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    const form = (fields: Record<string, string>) =>
      new Request("http://localhost/api/admin/items/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          csrf: CSRF, intent: "edit", mode: "philosopher", slug: "al-hazman", type: "post", title: "על הזמן", summary: "", category: "פילוסופיה",
          seriesSlug: "", seriesOrder: "", tags: "זמן", status: "draft", publishedAt: "2026-09-01", abstract: "", body: "ישן", ...fields,
        }).toString(),
      });
    fs.writeFileSync(itemFile("al-hazman"), existing.replace("גוף.", "גוף חדש יותר."));
    const res = await POST(form({ version: sha(existing) }));
    expect(res.headers.get("location")).toContain("error=conflict");
    expect(fs.readFileSync(itemFile("al-hazman"), "utf8")).toContain("גוף חדש יותר.");
  });
});

// ---- 2. two local creates of one slug ----

describe("local creates are exclusive", () => {
  it("two concurrent creates of one slug: one is saved, the other gets 'exists', the first is not replaced", async () => {
    const { saveItem } = await import("@/lib/editor");
    const form = (title: string) => ({
      intent: "create" as const, mode: "philosopher" as const, slug: "twin", type: "post" as const, title, summary: "", category: "פילוסופיה",
      seriesSlug: "", seriesOrder: "", tags: "", status: "draft" as const, publishedAt: "2026-09-01", comments: true, abstract: "", body: title,
    });
    const results = await Promise.all([saveItem(form("ראשון")), saveItem(form("שני"))]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.error === "exists")).toHaveLength(1);
    const winner = results[0].ok ? "ראשון" : "שני";
    expect(matter(fs.readFileSync(itemFile("twin"), "utf8")).data.title).toBe(winner);
  });

  it("the local store's exclusive write fails with 'exists' and leaves the file and no temp file", async () => {
    const store = createLocalStore();
    await store.commit([{ path: "web/content/x.md", content: "one", exclusive: true }], "m");
    const err = await store.commit([{ path: "web/content/x.md", content: "two", exclusive: true }], "m").catch((e) => e);
    expect(err).toBeInstanceOf(ContentStoreError);
    expect(err.code).toBe("exists");
    expect(fs.readFileSync(path.join(dir, "content", "x.md"), "utf8")).toBe("one");
    expect(fs.readdirSync(path.join(dir, "content")).filter((f) => f.endsWith(".tmp"))).toEqual([]);
  });
});

// ---- 3. read dependencies on the GitHub store ----

const API = "https://api.github.com/repos/o/r";
const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
function github(changedMeanwhile: string[]) {
  const state = { head: "head1" };
  let n = 0;
  const parents: string[][] = [];
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const p = url.slice(API.length);
    const method = init.method ?? "GET";
    if (p === "/git/ref/heads/main") return jsonRes({ object: { sha: state.head } });
    const c = /^\/git\/commits\/(\w+)$/.exec(p);
    if (c) return jsonRes({ tree: { sha: `tree-of-${c[1]}` } });
    if (p.startsWith("/contents/web/content/items/philosopher?")) return jsonRes([{ name: "a.md" }, { name: "b.md" }]);
    if (p.startsWith("/contents/")) return new Response("---\nseries: {slug: s, order: 3}\n---\n", { headers: { "content-type": "application/vnd.github.raw" } });
    if (p === "/git/blobs") return jsonRes({ sha: `blob${++n}` }, 201);
    if (p === "/git/trees") return jsonRes({ sha: `tree${++n}` }, 201);
    if (p === "/git/commits") {
      parents.push(JSON.parse(init.body as string).parents);
      return jsonRes({ sha: `commit${++n}` }, 201);
    }
    if (p === "/git/refs/heads/main" && method === "PATCH") {
      if (parents.at(-1)![0] !== state.head) return jsonRes({}, 422);
      state.head = JSON.parse(init.body as string).sha;
      return jsonRes({});
    }
    if (p.startsWith("/compare/")) return jsonRes({ status: "ahead", files: changedMeanwhile.map((filename) => ({ filename })) });
    return jsonRes({}, 404);
  }) as unknown as typeof fetch;
  return { state, parents, store: createGitHubStore({ token: "t", repo: "o/r", fetch: fetchImpl }) };
}

describe("read dependencies: a decision from a stale read is never replayed", () => {
  it("a file the action only READ changed meanwhile (e.g. the series' highest order) → conflict", async () => {
    const { state, store } = github(["web/content/items/philosopher/b.md"]);
    await store.read("web/content/items/philosopher/b.md"); // read order 3, will write order 4 elsewhere
    state.head = "other";
    const err = await store.commit([{ path: "web/content/items/philosopher/new.md", content: "order: 4" }], "m").catch((e) => e);
    expect(err).toMatchObject({ code: "conflict" });
  });

  it("a new file inside a folder the action LISTED → conflict", async () => {
    const { state, store } = github(["web/content/items/philosopher/c.md"]);
    await store.list("web/content/items/philosopher");
    state.head = "other";
    await expect(store.commit([{ path: "web/content/items/philosopher/new.md", content: "x" }], "m")).rejects.toMatchObject({ code: "conflict" });
  });

  it("a file the action checked as absent was created meanwhile → conflict", async () => {
    const { state, store } = github(["web/content/items/philosopher/new.md"]);
    await store.exists("web/content/items/philosopher/new.md");
    state.head = "other";
    await expect(store.commit([{ path: "web/content/items/philosopher/x.md", content: "x" }], "m")).rejects.toMatchObject({ code: "conflict" });
  });

  it("only unrelated files changed → rebuilt on the new head", async () => {
    const { state, parents, store } = github(["web/content/topics.yaml", "web/content/items/developer/z.md"]);
    await store.list("web/content/items/philosopher");
    await store.read("web/content/items/philosopher/b.md");
    state.head = "other";
    const r = await store.commit([{ path: "web/content/items/philosopher/new.md", content: "x" }], "m");
    expect(r.commit?.sha).toBe(state.head);
    expect(parents).toEqual([["head1"], ["other"]]);
  });
});

// ---- 4. legacy publish runs the safety gate ----

describe("the legacy item route runs the public-safety gate", () => {
  it("a publish with a blocked string is refused before anything is written", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    const res = await POST(
      new Request("http://localhost/api/admin/items/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          csrf: CSRF, intent: "create", version: "absent", mode: "philosopher", slug: "leaky", type: "post", title: "דליפה", summary: "", category: "פילוסופיה",
          seriesSlug: "", seriesOrder: "", tags: "", status: "published", publishedAt: "2026-09-01", abstract: "", body: "ראו http://localhost:3000/x",
        }).toString(),
      }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("error=safety");
    expect(fs.existsSync(itemFile("leaky"))).toBe(false);
  });

  it("the same text saved as a draft is refused too (the content repo is public)", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    const res = await POST(
      new Request("http://localhost/api/admin/items/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          csrf: CSRF, intent: "create", version: "absent", mode: "philosopher", slug: "leaky", type: "post", title: "דליפה", summary: "", category: "פילוסופיה",
          seriesSlug: "", seriesOrder: "", tags: "", status: "draft", publishedAt: "2026-09-01", abstract: "", body: "ראו http://localhost:3000/x",
        }).toString(),
      }),
    );
    expect(res.headers.get("location")).toContain("error=safety");
    expect(fs.existsSync(itemFile("leaky"))).toBe(false);
  });

  it.each([{ slug: "sc-12345" }, { seriesSlug: "sc-12345", seriesOrder: "1" }])("a blocked slug or series slug is refused: %o", async (names) => {
    const { POST } = await import("@/app/api/admin/items/route");
    const res = await POST(
      new Request("http://localhost/api/admin/items/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          csrf: CSRF, intent: "create", version: "absent", mode: "philosopher", slug: "clean", type: "post", title: "כותרת", summary: "", category: "פילוסופיה",
          seriesSlug: "", seriesOrder: "", tags: "", status: "draft", publishedAt: "2026-09-01", abstract: "", body: "גוף", ...names,
        }).toString(),
      }),
    );
    expect(res.headers.get("location")).toContain("error=safety");
    expect(fs.existsSync(itemFile(names.slug ?? "clean"))).toBe(false);
  });
});
