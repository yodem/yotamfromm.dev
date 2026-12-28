// Reads and writes content/topics.yaml (CONTENT_DIR in tests). Writable under the same rule as the content editor
// (lib/editor.ts): the test stub, `next dev`, or Vercel with the GitHub store configured (one commit per change).
// On Vercel without it the admin screen is read-only and Yotam edits the file in the repo.
import { randomBytes } from "node:crypto";
import path from "node:path";
import { CORE_SCHEMA, safeDump, safeLoad } from "js-yaml";
import { isStubEnabled } from "@/lib/config";
import { contentDir } from "@/lib/content";
import { getContentStore, githubStoreConfig, type ContentStore } from "@/lib/content-store";
import { TopicsFile, type Topic } from "./schema";

/** Same rule as lib/editor.ts isEditorEnabled (kept here so this module does not pull the image pipeline in). */
export const isTopicsWritable = (): boolean =>
  isStubEnabled() || (process.env.NODE_ENV === "development" && !process.env.VERCEL) || githubStoreConfig() !== null;

const TOPICS_PATH = "web/content/topics.yaml";

export const topicsFile = (): string => path.join(contentDir(), "topics.yaml");

export class TopicsFileError extends Error {}

const NOTE =
  "רשימת הנושאים (E1). הצעות נשארות במצב proposed (מוצע) עד שיותם מאשר אותן. priority: 1 הוא הבא בתור, בכל מצב בנפרד.";

/** Parses the file's text. CORE_SCHEMA keeps an unquoted 2026-10-24 a string (the default schema makes it a Date). */
export function parseTopics(text: string): TopicsFile {
  let raw: unknown;
  try {
    raw = safeLoad(text, { schema: CORE_SCHEMA, filename: "topics.yaml" });
  } catch (e) {
    throw new TopicsFileError(`topics.yaml is not valid YAML: ${(e as Error).message}`);
  }
  const parsed = TopicsFile.safeParse(raw ?? { version: 1, topics: [] });
  if (!parsed.success) throw new TopicsFileError(`topics.yaml does not match the schema: ${parsed.error.message}`);
  return parsed.data;
}

export function serialiseTopics(topics: readonly Topic[], note: string = NOTE): string {
  const file = TopicsFile.parse({ version: 1, note, topics });
  return safeDump(file, { schema: CORE_SCHEMA, lineWidth: 120, noRefs: true });
}

/** The backlog. A missing file is an empty backlog; a malformed one throws TopicsFileError. */
export async function readTopics(store: ContentStore = getContentStore()): Promise<TopicsFile> {
  const text = await store.read(TOPICS_PATH, "utf8");
  return text === null ? { version: 1, topics: [] } : parseTopics(text);
}

// One admin, one process: writes are serialised so two quick clicks cannot interleave read-modify-write.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Read, change, validate, write (atomic locally; one commit on GitHub). The read and the write go through ONE store, so
 * on GitHub both are pinned to the same head and a topics change made meanwhile is a conflict, never overwritten.
 * `change` returns the new list or only a result for no write.
 */
export function updateTopics<T>(change: (file: TopicsFile) => { topics: Topic[]; result: T } | { result: T }): Promise<T> {
  const run = queue.then(async () => {
    const store = getContentStore();
    const file = await readTopics(store);
    const out = change(file);
    if ("topics" in out) {
      const text = serialiseTopics(out.topics, file.note ?? NOTE);
      await store.commit([{ path: TOPICS_PATH, content: text }], "content(admin): topics");
    }
    return out.result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** A fresh topic id: t-<yyyymmdd>-<6 hex>. */
export const newTopicId = (today: string): string => `t-${today.replaceAll("-", "")}-${randomBytes(3).toString("hex")}`;

/** Today in Israel, YYYY-MM-DD. */
export const today = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
