import fs from "node:fs";
import { stagedCoverFile } from "@/lib/images/staged";
import { previewDrafts } from "@/lib/preview";

// Staged (unpublished) covers, for the local draft preview only. Anywhere else, including every Vercel build, this
// is a plain 404, so a draft's cover can never be fetched from the public site.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const notFound = () => new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (!previewDrafts()) return notFound();
  const file = stagedCoverFile((await params).slug);
  if (!file || !fs.existsSync(file)) return notFound();
  return new Response(new Uint8Array(fs.readFileSync(file)), {
    headers: { "content-type": "image/webp", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}
