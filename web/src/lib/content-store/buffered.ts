// One admin action = one commit. The library code commits in several steps (item, cover, extras, a bulk batch); over a
// transactional store (GitHub) this wrapper only records those changes and flush() sends them as ONE inner commit.
// Reads, exists and list see the pending writes and deletes on top of the inner store, so later steps of the same
// action see earlier ones. Over the local store it passes every write straight through and flush() does nothing:
// files are written one by one as before, so a late failure (a cover copy) never hides an item that was written.
import { checkPath, type Change, type CommitResult, type ContentStore } from "./types";

export type BufferedStore = ContentStore & { flush(message: string): Promise<CommitResult> };

const parentOf = (p: string): string => p.slice(0, p.lastIndexOf("/"));

export function createBufferedStore(inner: ContentStore): BufferedStore {
  if (!inner.transactional) {
    return {
      read: inner.read.bind(inner) as ContentStore["read"],
      exists: (p) => inner.exists(p),
      list: (d) => inner.list(d),
      commit: (changes, message) => inner.commit(changes, message),
      flush: async () => ({}),
    };
  }

  // Map keeps the order of first appearance; set() on an existing key keeps its place and replaces the value.
  const pending = new Map<string, string | Buffer | null>();
  const exclusive = new Set<string>(); // creates that must stay creates when flushed

  async function read(p: string, encoding: "utf8"): Promise<string | null>;
  async function read(p: string, encoding?: undefined): Promise<Buffer | null>;
  async function read(p: string, encoding?: "utf8"): Promise<string | Buffer | null> {
    const path = checkPath(p);
    if (!pending.has(path)) return encoding ? inner.read(path, encoding) : inner.read(path);
    const c = pending.get(path)!;
    if (c === null) return null;
    if (encoding) return typeof c === "string" ? c : c.toString("utf8");
    return typeof c === "string" ? Buffer.from(c, "utf8") : Buffer.from(c);
  }

  return {
    transactional: true,
    read,
    async exists(p) {
      const path = checkPath(p);
      return pending.has(path) ? pending.get(path) !== null : inner.exists(path);
    },
    async list(dir) {
      const d = checkPath(dir);
      const names = new Set(await inner.list(d));
      for (const [path, content] of pending) {
        if (parentOf(path) === d) {
          const name = path.slice(d.length + 1);
          if (content === null) names.delete(name);
          else names.add(name);
        } else if (content !== null && path.startsWith(`${d}/`)) names.add(path.slice(d.length + 1).split("/")[0]); // a new subfolder
      }
      return [...names].sort();
    },
    async commit(changes: readonly Change[]): Promise<CommitResult> {
      const paths = changes.map((c) => checkPath(c.path)); // rejected now, not at flush
      changes.forEach((c, i) => {
        pending.set(paths[i], c.content);
        if (c.exclusive) exclusive.add(paths[i]);
      });
      return {};
    },
    async flush(message: string): Promise<CommitResult> {
      if (pending.size === 0) return {};
      const changes: Change[] = [...pending].map(([path, content]) => (exclusive.has(path) && content !== null ? { path, content, exclusive: true } : { path, content }));
      const result = await inner.commit(changes, message);
      pending.clear();
      exclusive.clear();
      return result;
    },
  };
}
