import { otherMethod } from "@/lib/admin-guard";
import { editorWrite, readJson } from "@/lib/cms/editor/guard";
import { regenerateCover } from "@/lib/cms/editor/media";
import { json } from "@/lib/http";
import type { Mode } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const maxDuration = 900;

/**
 * "Regenerate cover": runs the local image pipeline (scripts/images/regenerate.mjs <mode> <slug>) as a child process
 * with an allowlisted env. The new cover is staged (not on the site) until the item is published.
 * 503 when the configured provider is not available on this machine. Body: { csrf, mode, slug }.
 */
export async function POST(req: Request) {
  const access = await editorWrite(req);
  if (access instanceof Response) return access;
  const body = await readJson(req, 10_000);
  if (body instanceof Response) return body;
  if (!access.csrfOk(body.csrf)) return json({ error: "csrf" }, 403);
  const result = await regenerateCover(String(body.mode ?? "") as Mode, String(body.slug ?? ""));
  if (!result.ok) {
    const status = { unavailable: 503, noBrief: 409, busy: 409, failed: 502, invalid: 400 }[result.error];
    return json(result, status);
  }
  return json(result);
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
