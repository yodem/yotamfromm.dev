// Stale-form guard: an edit form carries the version of the entry it was loaded from (itemVersion; "absent" for a
// new entry). A save is refused as a conflict when the entry's version now differs, so a second device saving an
// older form never overwrites a newer save. On the GitHub store the check reads at the action's pinned head, and that
// read is a dependency of the commit, so a change landing after the check is a conflict too. Server-only.
import { githubStoreConfig, type ContentStore } from "@/lib/content-store";
import { itemVersion } from "@/lib/editor";

const VERSION = /^(?:[0-9a-f]{64}|absent)$/;

/**
 * "ok", "conflict" (the entry changed since the form loaded) or "invalid" (a malformed version). A form with no
 * version is accepted locally (older forms, scripts) but refused on the GitHub store, whose editor always sends one.
 */
export async function checkVersion(store: ContentStore, mode: string, slug: string, given: unknown): Promise<"ok" | "conflict" | "invalid"> {
  if (given === undefined || given === null || given === "") return githubStoreConfig() ? "invalid" : "ok";
  if (typeof given !== "string" || !VERSION.test(given)) return "invalid";
  return (await itemVersion(store, mode, slug)) === given ? "ok" : "conflict";
}
