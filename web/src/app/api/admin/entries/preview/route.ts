import { otherMethod } from "@/lib/admin-guard";
import { editorWrite, readJson } from "@/lib/cms/editor/guard";
import { json } from "@/lib/http";
import { renderMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

/**
 * The editor's live preview: Markdown → HTML through the site's own renderer (lib/markdown.ts: raw HTML dropped,
 * every URL through the allowlist), so the preview is sanitised exactly like the public page. Nothing is written.
 * Body: { csrf, body }.
 */
export async function POST(req: Request) {
  const access = await editorWrite(req);
  if (access instanceof Response) return access;
  const body = await readJson(req, 1_000_000);
  if (body instanceof Response) return body;
  if (!access.csrfOk(body.csrf)) return json({ error: "csrf" }, 403);
  if (typeof body.body !== "string" || body.body.length > 200_000) return json({ error: "invalid" }, 400);
  return json({ html: await renderMarkdown(body.body, "he") });
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
