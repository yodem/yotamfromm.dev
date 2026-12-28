// Which ContentStore the admin writes through. Local file system in dev and the e2e stub; the GitHub store (one commit
// per admin save) on Vercel once CONTENT_GITHUB_TOKEN and CONTENT_GITHUB_REPO are set. `roots` redirects the local
// store's directories (tests and callers that take dirs) and does not affect the GitHub store.
import { createHash } from "node:crypto";
import { createGitHubStore } from "./github";
import { createLocalStore, defaultRoots, type LocalRoots } from "./local";
import type { ContentStore } from "./types";

/** The version of a file that does not exist (a new entry's form carries it). */
export const ABSENT_VERSION = "absent";

/**
 * A file's version as this store sees it: the SHA-256 of its bytes, or ABSENT_VERSION. An edit form carries the version
 * it was loaded from; a save whose entry has a different version now was made from a stale form and is refused.
 */
export async function fileVersion(store: ContentStore, path: string): Promise<string> {
  const bytes = await store.read(path);
  return bytes === null ? ABSENT_VERSION : createHash("sha256").update(bytes).digest("hex");
}

const REPO = /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * The GitHub store's settings, or null. Both env vars AND VERCEL must be set: locally (and under the e2e stub) the
 * files are written as before. A repo that is not "owner/name" counts as not configured. Read at call time.
 */
export function githubStoreConfig(): { token: string; repo: string } | null {
  const token = process.env.CONTENT_GITHUB_TOKEN?.trim();
  const repo = process.env.CONTENT_GITHUB_REPO?.trim();
  if (!token || !repo || !process.env.VERCEL || !REPO.test(repo)) return null;
  return { token, repo };
}

/** The commit page for a sha, built from CONTENT_GITHUB_REPO (server-side); null unless both look right. */
export function commitUrl(sha: unknown): string | null {
  const repo = process.env.CONTENT_GITHUB_REPO?.trim();
  if (typeof sha !== "string" || !/^[0-9a-f]{40}$/.test(sha) || !repo || !REPO.test(repo)) return null;
  return `https://github.com/${repo}/commit/${sha}`;
}

export function getContentStore(roots: Partial<LocalRoots> = {}): ContentStore {
  const gh = githubStoreConfig();
  if (gh) return createGitHubStore(gh);
  return createLocalStore(() => ({ ...defaultRoots(), ...roots }));
}

/** Store path of an item file. */
export const itemPath = (mode: string, slug: string): string => `web/content/items/${mode}/${slug}.md`;

export * from "./types";
export { createLocalStore, defaultRoots, type LocalRoots } from "./local";
export { createBufferedStore, type BufferedStore } from "./buffered";
