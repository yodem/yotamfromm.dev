import { revalidatePath } from "next/cache";
import { otherMethod } from "@/lib/admin-guard";
import { editorWrite, readJson } from "@/lib/cms/editor/guard";
import { editorOptions } from "@/lib/cms/editor/options";
import { resolveCollection } from "@/lib/cms/editor/registry";
import { parseDraft, saveEntry } from "@/lib/cms/editor/save";
import { flushStore } from "@/lib/cms/editor/flush";
import { checkVersion } from "@/lib/cms/editor/version";
import { createBufferedStore, getContentStore } from "@/lib/content-store";
import { itemVersion, listItems } from "@/lib/editor";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Save or publish one entry from the CMS editor (JSON). admin → editor mode → Origin → CSRF → the collection
 * (an item collection from the registry) → the field rules → lib/editor.ts saveItem (allowlist + ContentItem).
 * Body: { csrf, intent: "create" | "edit", collection, draft }. "Publish" is a save with draft.status "published".
 * Everything the save writes (item, cover, extras) is buffered and flushed as ONE commit; the response carries
 * `commit: { sha, url }` when the store made one (the GitHub store). The body's `version` (the entry's version when the
 * form loaded, "absent" for a new one) must still match, else 409 conflict; the response carries the new version.
 */
export async function POST(req: Request) {
  const access = await editorWrite(req);
  if (access instanceof Response) return access;
  const body = await readJson(req, 1_500_000);
  if (body instanceof Response) return body;
  if (!access.csrfOk(body.csrf)) return json({ error: "csrf" }, 403);

  const intent = body.intent === "create" ? "create" : body.intent === "edit" ? "edit" : undefined;
  const resolved = resolveCollection(typeof body.collection === "string" ? body.collection : "");
  const draft = parseDraft(body.draft);
  if (!intent || resolved.kind !== "items" || !draft) return json({ error: "invalid" }, 400);
  const c = resolved.collection;

  let taken: string[] = [];
  try {
    taken = editorOptions(listItems(), c.mode).takenSlugs;
  } catch {
    return json({ error: "load" }, 500); // a malformed content file: nothing is written
  }
  const store = createBufferedStore(getContentStore());
  const v = await checkVersion(store, c.mode, draft.slug, body.version);
  if (v !== "ok") return v === "conflict" ? json({ error: "conflict" }, 409) : json({ error: "invalid" }, 400);
  const result = await saveEntry(draft, intent, c, taken, { revalidate: () => revalidatePath("/", "layout"), store });
  if (!result.ok) {
    const status = result.error === "invalid" || result.error === "safety" ? 422 : result.error === "exists" ? 409 : result.error === "missing" ? 404 : 500;
    return json(result, status);
  }
  const version = await itemVersion(store, c.mode, draft.slug); // what the form holds now (pending writes included)
  const flushed = await flushStore(store, `content(admin): ${intent} ${c.mode}/${draft.slug}`);
  if (!flushed.ok) return json({ error: flushed.error }, flushed.status);
  return json(flushed.commit ? { ...result, version, commit: flushed.commit } : { ...result, version });
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
