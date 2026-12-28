// GitHub ContentStore against a fake fetch that records every request; no network.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGitHubStore } from "@/lib/content-store/github";
import { ContentStoreError } from "@/lib/content-store/types";

const TOKEN = "ghp_FAKE_TOKEN_do_not_leak_123";
const API = "https://api.github.com/repos/o/r";

type Req = { method: string; url: string; headers: Record<string, string>; body: any; cache?: RequestCache };
type Handler = (req: Req) => Response | undefined;

const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const rawRes = (body: string | Buffer) => new Response(typeof body === "string" ? body : new Uint8Array(body), { status: 200, headers: { "content-type": "application/vnd.github.raw; charset=utf-8" } });

/** A fake GitHub: `extra` handlers run first, then a default happy path for the git data API. */
function fake(extra: Handler[] = [], headSha = "head1") {
  const calls: Req[] = [];
  let n = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const req: Req = {
      method: init.method ?? "GET",
      url,
      headers: init.headers as Record<string, string>,
      body: init.body ? JSON.parse(init.body as string) : undefined,
      cache: init.cache,
    };
    calls.push(req);
    for (const h of extra) {
      const r = h(req);
      if (r) return r;
    }
    const path = url.slice(API.length);
    if (path === "/git/ref/heads/main") return jsonRes({ object: { sha: headSha } });
    if (path === `/git/commits/${headSha}`) return jsonRes({ tree: { sha: `tree-of-${headSha}` } });
    if (path === "/git/blobs") return jsonRes({ sha: `blob${++n}` }, 201);
    if (path === "/git/trees") return jsonRes({ sha: `tree${++n}` }, 201);
    if (path === "/git/commits") return jsonRes({ sha: `commit${++n}` }, 201);
    if (path === "/git/refs/heads/main") return jsonRes({});
    if (path.startsWith("/compare/")) return jsonRes({ status: "ahead", files: [] });
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
  return { calls, store: createGitHubStore({ token: TOKEN, repo: "o/r", fetch: fetchImpl }) };
}

const posts = (calls: Req[], suffix: string) => calls.filter((c) => c.method === "POST" && c.url.endsWith(suffix));
const patches = (calls: Req[]) => calls.filter((c) => c.method === "PATCH");

afterEach(() => vi.restoreAllMocks());

describe("github store: reads", () => {
  it("reads text and bytes from the branch head with the raw media type; a miss is null / false", async () => {
    const bytes = Buffer.from([0, 255, 1, 2]);
    const { calls, store } = fake([
      (r) => (r.url.includes("/contents/web/content/a.md") ? rawRes("héllo") : undefined),
      (r) => (r.url.includes("/contents/web/public/media/x.bin") ? rawRes(bytes) : undefined),
    ]);
    expect(await store.read("web/content/a.md", "utf8")).toBe("héllo");
    expect(await store.read("web/public/media/x.bin")).toEqual(bytes);
    expect(await store.read("web/content/nope.md", "utf8")).toBeNull();
    expect(await store.exists("web/content/a.md")).toBe(true);
    expect(await store.exists("web/content/nope.md")).toBe(false);
    // Pinned: the head is looked up once, then every read is at that commit sha.
    expect(calls.filter((c) => c.url.endsWith("/git/ref/heads/main"))).toHaveLength(1);
    const first = calls.find((c) => c.url.includes("/contents/"))!;
    expect(first.url).toBe(`${API}/contents/web/content/a.md?ref=head1`);
    expect(calls.filter((c) => c.url.includes("/contents/")).every((c) => c.url.endsWith("?ref=head1"))).toBe(true);
    expect(first.headers.Accept).toBe("application/vnd.github.raw");
    expect(first.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(first.headers["X-GitHub-Api-Version"]).toBe("2022-11-28");
    expect(first.headers["User-Agent"]).toBeTruthy();
  });

  it("reading a directory returns null", async () => {
    const { store } = fake([(r) => (r.url.includes("/contents/") ? jsonRes([{ name: "a.md" }]) : undefined)]);
    expect(await store.read("web/content/posts", "utf8")).toBeNull();
  });

  it("lists names sorted; a missing folder is []", async () => {
    const { store } = fake([(r) => (r.url.includes("/contents/web/content/posts") ? jsonRes([{ name: "b.md" }, { name: "a.md" }, { name: "c" }]) : undefined)]);
    expect(await store.list("web/content/posts")).toEqual(["a.md", "b.md", "c"]);
    expect(await store.list("web/content/none")).toEqual([]);
  });
});

describe("github store: commit", () => {
  it("makes one commit and one ref move for many files, on top of the head tree", async () => {
    const { calls, store } = fake();
    const res = await store.commit(
      [
        { path: "web/content/a.md", content: "A" },
        { path: "web/content/b.md", content: "B" },
      ],
      "edit two",
    );
    expect(posts(calls, "/git/commits")).toHaveLength(1);
    expect(patches(calls)).toHaveLength(1);
    expect(posts(calls, "/git/blobs")).toHaveLength(2);
    const tree = posts(calls, "/git/trees")[0].body;
    expect(tree.base_tree).toBe("tree-of-head1");
    expect(tree.tree.map((e: any) => [e.path, e.mode, e.type])).toEqual([
      ["web/content/a.md", "100644", "blob"],
      ["web/content/b.md", "100644", "blob"],
    ]);
    const commit = posts(calls, "/git/commits")[0].body;
    expect(commit).toMatchObject({ message: "edit two", parents: ["head1"] });
    expect(patches(calls)[0].url).toBe(`${API}/git/refs/heads/main`);
    expect(patches(calls)[0].body).toEqual({ sha: expect.stringMatching(/^commit/), force: false });
    expect(res.commit?.url).toBe(`https://github.com/o/r/commit/${res.commit?.sha}`);
  });

  it("sends every blob base64, binary byte-exact", async () => {
    const bin = Buffer.from([0, 1, 2, 253, 254, 255]);
    const { calls, store } = fake();
    await store.commit(
      [
        { path: "web/public/media/x.png", content: bin },
        { path: "web/content/t.md", content: "שלום" },
      ],
      "m",
    );
    const blobs = posts(calls, "/git/blobs").map((c) => c.body);
    expect(blobs.every((b) => b.encoding === "base64")).toBe(true);
    expect(Buffer.from(blobs[0].content, "base64")).toEqual(bin);
    expect(Buffer.from(blobs[1].content, "base64").toString("utf8")).toBe("שלום");
  });

  it("a delete is a tree entry with sha null and creates no blob", async () => {
    const { calls, store } = fake();
    await store.commit([{ path: "web/content/old.md", content: null }], "rm");
    expect(posts(calls, "/git/blobs")).toHaveLength(0);
    expect(posts(calls, "/git/trees")[0].body.tree).toEqual([{ path: "web/content/old.md", mode: "100644", type: "blob", sha: null }]);
  });

  it("no changes means no request", async () => {
    const { calls, store } = fake();
    expect(await store.commit([], "m")).toEqual({});
    expect(calls).toHaveLength(0);
  });

  it("rejects a path outside the allowlist before any request, even when it is not the first change", async () => {
    const { calls, store } = fake();
    await expect(store.commit([{ path: "web/content/ok.md", content: "x" }, { path: "web/src/evil.ts", content: "x" }], "m")).rejects.toMatchObject({ code: "path" });
    await expect(store.read("../etc/passwd", "utf8")).rejects.toBeInstanceOf(ContentStoreError);
    await expect(store.list("web/src")).rejects.toMatchObject({ code: "path" });
    expect(calls).toHaveLength(0);
  });

  it("retries once on the new head when the ref moved (422)", async () => {
    let head = "head1";
    let patchCount = 0;
    const { calls, store } = fake([
      (r) => {
        if (r.method === "PATCH" && ++patchCount === 1) {
          head = "head2";
          return jsonRes({}, 422);
        }
      },
      (r) => (r.url.endsWith("/git/ref/heads/main") && head === "head2" ? jsonRes({ object: { sha: "head2" } }) : undefined),
      (r) => (r.url.endsWith("/git/commits/head2") ? jsonRes({ tree: { sha: "tree-of-head2" } }) : undefined),
    ]);
    const res = await store.commit([{ path: "web/content/a.md", content: "A" }], "m");
    expect(patches(calls)).toHaveLength(2);
    expect(posts(calls, "/git/blobs")).toHaveLength(1);
    const commits = posts(calls, "/git/commits");
    expect(commits.map((c) => c.body.parents)).toEqual([["head1"], ["head2"]]);
    expect(posts(calls, "/git/trees")[1].body.base_tree).toBe("tree-of-head2");
    expect(calls.filter((c) => c.url.includes("/compare/")).map((c) => c.url)).toEqual([`${API}/compare/head1...head2`]);
    expect(res.commit?.sha).toBeTruthy();
  });

  it("a second 422 is a conflict", async () => {
    const { calls, store } = fake([(r) => (r.method === "PATCH" ? jsonRes({}, 422) : undefined)]);
    await expect(store.commit([{ path: "web/content/a.md", content: "A" }], "m")).rejects.toMatchObject({ code: "conflict" });
    expect(patches(calls)).toHaveLength(2);
  });
});

describe("github store: the token never leaks", () => {
  it("is absent from errors and console output on failure paths", async () => {
    const spies = (["log", "info", "debug", "warn", "error"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const echo = (r: Req) => `${JSON.stringify(r.headers)}`; // a hostile server echoing the request headers
    const scenarios: Handler[][] = [
      [(r) => (r.url.includes("/git/ref/heads") ? new Response(echo(r), { status: 404 }) : undefined)],
      [(r) => (r.url.endsWith("/git/blobs") ? new Response(echo(r), { status: 500 }) : undefined)],
      [(r) => (r.method === "PATCH" ? new Response(echo(r), { status: 422 }) : undefined)],
      [() => { throw new Error(`socket closed for Bearer ${TOKEN}`); }],
    ];
    for (const extra of scenarios) {
      const { store } = fake(extra);
      const err = await store.commit([{ path: "web/content/a.md", content: "A" }], "m").catch((e) => e);
      expect(err).toBeInstanceOf(ContentStoreError);
      expect(`${err.message}\n${err.stack}\n${String(err.cause ?? "")}`).not.toContain(TOKEN);
    }
    const out = spies.flatMap((s) => s.mock.calls).flat().map(String).join("\n");
    expect(out).not.toContain(TOKEN);
  });

  it("reports a non-2xx as an io error with operation and status", async () => {
    const { store } = fake([(r) => (r.url.endsWith("/git/blobs") ? new Response("x", { status: 500 }) : undefined)]);
    await expect(store.commit([{ path: "web/content/a.md", content: "A" }], "m")).rejects.toMatchObject({ code: "io", message: "github create blob 500" });
  });
});

describe("github store: caching", () => {
  it("every request (reads, list, the whole commit chain) is sent with cache: no-store", async () => {
    const { calls, store } = fake([(r) => (r.url.includes("/contents/web/content/a.md") ? rawRes("x") : undefined)]);
    await store.read("web/content/a.md", "utf8");
    await store.list("web/content/posts");
    await store.commit([{ path: "web/content/a.md", content: "y" }], "m");
    expect(calls.length).toBeGreaterThan(5);
    expect(calls.every((c) => c.cache === "no-store")).toBe(true);
  });
});
