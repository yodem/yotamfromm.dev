// The GitHub ContentStore: reads come from the branch through the contents API; a commit is built with the git data
// API (blobs -> tree -> commit -> ref move), so one admin save is exactly one commit. fetch only, no SDK.
// One store = one admin action, pinned to the head commit it first sees: every read is at that sha and the commit is
// built on it, so nothing that landed in between is overwritten. Every file it read and every folder it listed is a
// dependency. If the branch moved (PATCH 422), the files changed since the pinned sha are compared with the ones this
// action read, listed or writes: none in common → rebuilt once on the new head; any in common → conflict (a decision
// made from a stale read, e.g. the next series order, is never replayed). Every request has a timeout and the whole action a deadline.
// Errors carry the operation and status only: never the token, never a response body.
import { checkPath, ContentStoreError, type Change, type CommitResult, type ContentStore } from "./types";

export interface GitHubStoreOptions {
  token: string;
  /** "owner/name" */
  repo: string;
  /** Default "main". */
  branch?: string;
  fetch?: typeof fetch;
  /** Default https://api.github.com */
  apiBase?: string;
  /** Per request, body included. Default 10 s. */
  requestTimeoutMs?: number;
  /** The whole action (this store's lifetime). Default 45 s, under a Vercel function's limit. */
  actionTimeoutMs?: number;
}

interface Head {
  sha: string;
  tree: string;
}

/** GitHub's compare API lists at most 300 files; a list that long may be cut, so it counts as touching everything. */
const COMPARE_FILE_CAP = 300;

export function createGitHubStore(opts: GitHubStoreOptions): ContentStore {
  const { token, repo } = opts;
  const branch = opts.branch ?? "main";
  const doFetch = opts.fetch ?? fetch;
  const base = (opts.apiBase ?? "https://api.github.com").replace(/\/+$/, "");
  const api = `${base}/repos/${repo}`;
  const requestMs = opts.requestTimeoutMs ?? 10_000;
  const deadline = AbortSignal.timeout(opts.actionTimeoutMs ?? 45_000);

  /** One request: fetch and `consume` its response under the same timeout. Anything unexpected becomes an "io" error. */
  async function call<T>(op: string, url: string, init: { method?: string; body?: unknown; accept?: string }, consume: (res: Response) => Promise<T>): Promise<T> {
    const signal = AbortSignal.any([AbortSignal.timeout(requestMs), deadline]);
    const why = (fallback: string) => new ContentStoreError("io", `github ${op} ${signal.aborted ? "timeout" : fallback}`);
    let res: Response;
    try {
      res = await doFetch(url, {
        method: init.method ?? "GET",
        cache: "no-store", // never let Next cache a branch read
        signal,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: init.accept ?? "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "yotam-site-content-store",
          ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
    } catch {
      throw why("network error"); // the original error is dropped on purpose
    }
    try {
      return await consume(res);
    } catch (e) {
      if (e instanceof ContentStoreError) throw e;
      throw why("bad response");
    }
  }

  /** A non-2xx answer: its body is dropped unread, and only the status is kept. */
  async function fail(op: string, res: Response): Promise<never> {
    await res.body?.cancel().catch(() => undefined);
    throw new ContentStoreError("io", `github ${op} ${res.status}`);
  }

  const json = <T>(op: string, url: string, init: { method?: string; body?: unknown } = {}): Promise<T> =>
    call(op, url, init, async (res) => (res.ok ? ((await res.json()) as T) : fail(op, res)));

  async function head(): Promise<Head> {
    const ref = await json<{ object: { sha: string } }>("get ref", `${api}/git/ref/heads/${encodeURIComponent(branch)}`);
    const commit = await json<{ tree: { sha: string } }>("get commit", `${api}/git/commits/${ref.object.sha}`);
    return { sha: ref.object.sha, tree: commit.tree.sha };
  }

  // What this action's decisions depend on: files read (found or not) and folders listed.
  const readFiles = new Set<string>();
  const listedDirs = new Set<string>();

  let pinned: Promise<Head> | undefined;
  /** The head this action works on, read once (a failed read is retried on the next call). */
  function pin(): Promise<Head> {
    pinned ??= head().catch((e) => {
      pinned = undefined;
      throw e;
    });
    return pinned;
  }

  const contentsUrl = (p: string, ref: string) => `${api}/contents/${p.split("/").map(encodeURIComponent).join("/")}?ref=${ref}`;

  async function readRaw(p: string): Promise<Buffer | null> {
    const clean = checkPath(p);
    const at = await pin();
    readFiles.add(clean);
    return call("read", contentsUrl(clean, at.sha), { accept: "application/vnd.github.raw" }, async (res) => {
      if (res.status === 404) {
        await res.body?.cancel().catch(() => undefined);
        return null;
      }
      if (!res.ok) return fail("read", res);
      if ((res.headers.get("content-type") ?? "").includes("application/json")) {
        await res.body?.cancel().catch(() => undefined);
        return null; // a directory listing, not a file
      }
      return Buffer.from(await res.arrayBuffer());
    });
  }

  async function read(p: string, encoding: "utf8"): Promise<string | null>;
  async function read(p: string, encoding?: undefined): Promise<Buffer | null>;
  async function read(p: string, encoding?: "utf8"): Promise<string | Buffer | null> {
    const buf = await readRaw(p);
    return buf && encoding ? buf.toString("utf8") : buf;
  }

  /**
   * Did anything this action depends on change between two commits: a file it writes or read, or anything inside a
   * folder it listed? A diverged or truncated comparison counts as yes.
   */
  async function touched(from: string, to: string, written: readonly string[]): Promise<boolean> {
    const cmp = await json<{ status?: string; files?: Array<{ filename: string; previous_filename?: string }> }>("compare", `${api}/compare/${from}...${to}`);
    if (cmp.status !== "ahead" || !Array.isArray(cmp.files) || cmp.files.length >= COMPARE_FILE_CAP) return true;
    const files = new Set([...written, ...readFiles]);
    const hit = (name: string) => files.has(name) || [...listedDirs].some((d) => name.startsWith(`${d}/`));
    return cmp.files.some((f) => hit(f.filename) || (f.previous_filename !== undefined && hit(f.previous_filename)));
  }

  return {
    transactional: true,
    read,
    async exists(p) {
      return (await readRaw(p)) !== null;
    },
    async list(dir) {
      const clean = checkPath(dir);
      const at = await pin();
      listedDirs.add(clean);
      return call("list", contentsUrl(clean, at.sha), {}, async (res) => {
        if (res.status === 404) {
          await res.body?.cancel().catch(() => undefined);
          return [];
        }
        if (!res.ok) return fail("list", res);
        const body = (await res.json()) as unknown;
        return Array.isArray(body) ? body.map((e: { name: string }) => e.name).sort() : []; // a file, not a folder
      });
    },
    async commit(changes: readonly Change[], message: string): Promise<CommitResult> {
      const paths = changes.map((c) => checkPath(c.path)); // every path is checked before any request
      if (changes.length === 0) return {};
      let at = await pin();
      // Blobs do not depend on the head, so they are made once and reused if the tree has to be rebuilt.
      const entries = await Promise.all(
        changes.map(async (c, i) => {
          if (c.content === null) return { path: paths[i], mode: "100644", type: "blob", sha: null };
          const content = (typeof c.content === "string" ? Buffer.from(c.content, "utf8") : c.content).toString("base64");
          const blob = await json<{ sha: string }>("create blob", `${api}/git/blobs`, { method: "POST", body: { content, encoding: "base64" } });
          return { path: paths[i], mode: "100644", type: "blob", sha: blob.sha };
        }),
      );
      for (let attempt = 0; ; attempt++) {
        const tree = await json<{ sha: string }>("create tree", `${api}/git/trees`, { method: "POST", body: { base_tree: at.tree, tree: entries } });
        const commit = await json<{ sha: string }>("create commit", `${api}/git/commits`, {
          method: "POST",
          body: { message, tree: tree.sha, parents: [at.sha] },
        });
        const moved = await call("update ref", `${api}/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: { sha: commit.sha, force: false } }, async (res) => {
          if (res.ok || res.status === 422) {
            await res.body?.cancel().catch(() => undefined);
            return res.status === 422;
          }
          return fail("update ref", res);
        });
        if (!moved) {
          pinned = Promise.resolve({ sha: commit.sha, tree: tree.sha }); // later reads in this action see this commit
          return { commit: { sha: commit.sha, url: `https://github.com/${repo}/commit/${commit.sha}` } };
        }
        if (attempt === 1) throw new ContentStoreError("conflict", "github update ref 422: branch moved twice");
        const now = await head();
        if (await touched(at.sha, now.sha, paths)) throw new ContentStoreError("conflict", "github update ref 422: a file this save read or changes was changed meanwhile");
        at = now;
        pinned = Promise.resolve(now);
      }
    },
  };
}
