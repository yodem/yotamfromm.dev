import fs from "node:fs";
import { otherMethod } from "@/lib/admin-guard";
import { editorRead } from "@/lib/cms/editor/guard";
import { stagedFile } from "@/lib/cms/editor/media";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * A staged (not yet public) cover, for the admin's own eyes: ?slug=. Behind the admin guard, never cached, never
 * indexed. The staged prompt is not served here (the list API gives it to the admin only).
 */
export async function GET(req: Request) {
  const access = await editorRead();
  if (access instanceof Response) return access;
  const slug = new URL(req.url).searchParams.get("slug") ?? "";
  const file = stagedFile(slug);
  if (!file) return json({ error: "not_found" }, 404);
  return new Response(new Uint8Array(fs.readFileSync(file)), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}

export { otherMethod as POST, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
