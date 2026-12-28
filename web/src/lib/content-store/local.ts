// The local ContentStore: today's behaviour on the file system. Writes are atomic (temp file + rename) with
// mkdir -p; a commit applies its changes in order and ignores the message. The three allowed prefixes map to
// directories that tests redirect with CONTENT_DIR / COVER_PUBLIC_DIR / COVER_STAGING_DIR.
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { contentDir } from "@/lib/content";
import { checkPath, ContentStoreError, CONTENT_PREFIX, MEDIA_PREFIX, STAGING_PREFIX, type Change, type CommitResult, type ContentStore } from "./types";

export interface LocalRoots {
  /** Directory behind web/content/. */
  content: string;
  /** Directory behind web/public/media/. */
  media: string;
  /** Directory behind web/scripts/images/proposed/. */
  staging: string;
}

/** Read on every call, so a test that changes the env between calls is followed. */
export const defaultRoots = (): LocalRoots => ({
  content: contentDir(),
  media: process.env.COVER_PUBLIC_DIR || path.join(process.cwd(), "public", "media"),
  staging: process.env.COVER_STAGING_DIR || path.join(process.cwd(), "scripts", "images", "proposed"),
});

/** The real file behind a store path, asserted to stay inside its root. */
function resolveFile(roots: LocalRoots, p: string): string {
  const clean = checkPath(p);
  const withSlash = `${clean}/`;
  const [root, prefix] = withSlash.startsWith(CONTENT_PREFIX)
    ? [roots.content, CONTENT_PREFIX]
    : withSlash.startsWith(MEDIA_PREFIX)
      ? [roots.media, MEDIA_PREFIX]
      : [roots.staging, STAGING_PREFIX];
  const rest = withSlash.slice(prefix.length).replace(/\/$/, "");
  const base = path.resolve(root);
  const file = rest ? path.resolve(base, ...rest.split("/")) : base;
  if (file !== base && !file.startsWith(base + path.sep)) throw new ContentStoreError("path", "path outside the content store");
  return file;
}

const missing = (e: unknown) => ["ENOENT", "ENOTDIR"].includes((e as NodeJS.ErrnoException).code ?? "");

/** Temp file + rename; exclusive: temp file + link, which fails when the target exists (no check-then-act race). */
async function atomicWrite(file: string, content: string | Buffer, exclusive = false): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now().toString(36)}${randomBytes(2).toString("hex")}.tmp`;
  await fs.writeFile(tmp, content, typeof content === "string" ? "utf8" : undefined);
  if (!exclusive) return fs.rename(tmp, file);
  try {
    await fs.link(tmp, file);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new ContentStoreError("exists", "file already exists");
    throw e;
  } finally {
    await fs.unlink(tmp).catch(() => undefined);
  }
}

export function createLocalStore(roots: () => LocalRoots = defaultRoots): ContentStore {
  async function read(p: string, encoding: "utf8"): Promise<string | null>;
  async function read(p: string, encoding?: undefined): Promise<Buffer | null>;
  async function read(p: string, encoding?: "utf8"): Promise<string | Buffer | null> {
    const file = resolveFile(roots(), p);
    try {
      return encoding ? await fs.readFile(file, "utf8") : await fs.readFile(file);
    } catch (e) {
      if (missing(e)) return null;
      throw e;
    }
  }
  return {
    read,
    async exists(p) {
      try {
        await fs.access(resolveFile(roots(), p));
        return true;
      } catch (e) {
        if (e instanceof ContentStoreError) throw e;
        return false;
      }
    },
    async list(dir) {
      try {
        return (await fs.readdir(resolveFile(roots(), dir))).sort();
      } catch (e) {
        if (missing(e)) return [];
        throw e;
      }
    },
    async commit(changes: readonly Change[], _message: string): Promise<CommitResult> {
      const r = roots();
      const files = changes.map((c) => resolveFile(r, c.path)); // every path is checked before anything is written
      for (const [i, c] of changes.entries()) {
        if (c.content === null) {
          try {
            await fs.unlink(files[i]);
          } catch (e) {
            if (!missing(e)) throw e;
          }
        } else await atomicWrite(files[i], c.content, c.exclusive === true);
      }
      return {};
    },
  };
}
