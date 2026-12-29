import { otherMethod } from "@/lib/admin-guard";
import { editorRead, editorWrite } from "@/lib/cms/editor/guard";
import { flushStore } from "@/lib/cms/editor/flush";
import { checkSafety, loadPatterns, nameText } from "@/lib/cms/safety";
import { createBufferedStore, getContentStore } from "@/lib/content-store";
import { filterMedia, listMedia, saveUpload, uploadName, UPLOAD_MAX_BYTES } from "@/lib/cms/editor/media";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** The Media Library list: ?q= (Hebrew-normalised search) and ?kind=published|staged|library. Admin only. */
export async function GET(req: Request) {
  const access = await editorRead();
  if (access instanceof Response) return access;
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 200);
  const kind = url.searchParams.get("kind") ?? "all";
  return json({ items: filterMedia(listMedia(), q, kind) });
}

/**
 * Upload one image (multipart: csrf, file, name). Checked by its first bytes (PNG, JPEG or WebP; never SVG), capped
 * at 8 MB, re-encoded to a 16:9 WebP under the cover cap without metadata, and written as
 * public/media/library/<slugified-name>-<hash>.webp. The client's file name never becomes a path.
 */
export async function POST(req: Request) {
  const access = await editorWrite(req);
  if (access instanceof Response) return access;
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > UPLOAD_MAX_BYTES + 64 * 1024) return json({ ok: false, error: "size" }, 413);
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) return json({ error: "invalid" }, 415);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  if (!access.csrfOk(form.get("csrf"))) return json({ error: "csrf" }, 403);
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) return json({ ok: false, error: "empty" }, 400);
  if (file.size > UPLOAD_MAX_BYTES) return json({ ok: false, error: "size" }, 413);
  const original = "name" in file && typeof file.name === "string" ? file.name : "";
  const given = String(form.get("name") ?? "");
  // The name becomes a path and a commit message in the public content repo.
  if (!checkSafety(nameText(`${given}\n${original}`), loadPatterns()).ok) return json({ ok: false, error: "name" }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Slugifying can form a match the typed name did not have (a space becomes a hyphen), so the final name is scanned
  // too, without its content hash. No final name: saveUpload refuses it below.
  const final = (uploadName(given, original, bytes) ?? "").replace(/-[0-9a-f]{8}$/, "");
  if (!checkSafety(nameText(final), loadPatterns()).ok) return json({ ok: false, error: "name" }, 400);
  const store = createBufferedStore(getContentStore());
  const result = await saveUpload({ bytes, name: original, given }, undefined, undefined, store);
  if (!result.ok) return json(result, result.error === "size" ? 413 : result.error === "type" ? 415 : result.error === "encode" ? 422 : 400);
  const flushed = await flushStore(store, `content(admin): upload media/library/${result.entry.id.replace(/^public:library\//, "")}`);
  if (!flushed.ok) return json({ ok: false, error: flushed.error }, flushed.status);
  return json(flushed.commit ? { ...result, commit: flushed.commit } : result, 201);
}

export { otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
