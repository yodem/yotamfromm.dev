// The ContentStore port: every write the admin makes to content/ or public/media/ goes through it, so the same code
// can write local files (dev, the e2e stub) or, later, commit to GitHub (live editing).
// Paths are repo-relative with forward slashes. Only the prefixes in ALLOWED_PREFIXES are valid; anything else
// (absolute paths, "..", backslashes, other folders) is rejected with a ContentStoreError.

/** Repo-relative prefixes the store may touch. The staging prefix holds generated covers waiting for publish. */
export const CONTENT_PREFIX = "web/content/";
export const MEDIA_PREFIX = "web/public/media/";
export const STAGING_PREFIX = "web/scripts/images/proposed/";
export const ALLOWED_PREFIXES = [CONTENT_PREFIX, MEDIA_PREFIX, STAGING_PREFIX] as const;

/** One file change in a commit. `content: null` deletes the file. */
export interface Change {
  path: string;
  content: string | Buffer | null;
  /** A create that must not replace an existing file. The local store enforces it atomically ("exists" error); on
   *  GitHub the action's read of the path (absent) is a dependency, so a file created meanwhile is a conflict. */
  exclusive?: boolean;
}

/** What a commit reports. A local store has no commit to point at; the GitHub store fills `commit`. */
export interface CommitResult {
  commit?: { sha: string; url: string };
}

export interface ContentStore {
  /** True when a commit lands all-or-nothing (GitHub). The local store applies changes one by one. */
  readonly transactional?: boolean;
  /** The file's contents, or null when it does not exist. Text with "utf8", else a Buffer. */
  read(path: string, encoding: "utf8"): Promise<string | null>;
  read(path: string, encoding?: undefined): Promise<Buffer | null>;
  exists(path: string): Promise<boolean>;
  /** Names (files and folders, sorted) directly inside `dir`; [] when it does not exist. */
  list(dir: string): Promise<string[]>;
  /** Apply the changes in order as one unit of work. `message` is the commit message (a local store ignores it). */
  commit(changes: readonly Change[], message: string): Promise<CommitResult>;
}

export class ContentStoreError extends Error {
  constructor(
    readonly code: "path" | "conflict" | "exists" | "io",
    message: string,
  ) {
    super(message);
    this.name = "ContentStoreError";
  }
}

/**
 * Validates a repo-relative path and returns it with no trailing slash. A directory may be passed to list() with or
 * without its trailing slash, including the bare prefix itself (e.g. "web/content").
 */
export function checkPath(p: unknown): string {
  if (typeof p !== "string" || !p || p.includes("\0") || p.includes("\\") || p.startsWith("/")) {
    throw new ContentStoreError("path", "invalid content path");
  }
  const trimmed = p.replace(/\/+$/, "");
  const segments = trimmed.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) throw new ContentStoreError("path", "invalid content path");
  const withSlash = `${trimmed}/`;
  if (!ALLOWED_PREFIXES.some((pre) => withSlash.startsWith(pre))) throw new ContentStoreError("path", "path outside the content store");
  return trimmed;
}
