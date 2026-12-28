// GET /api/export/<md|pdf|docx>/?path=<page path>[&copy=1] (r6 G27): a public page as a download. `copy=1` (md
// only) serves it inline for the panel's "copy Markdown". Each request is counted server-side (G28: hashed visitor,
// daily salt, no raw IP). Published content only: an unknown or draft page is a 404.
import { cleanPagePath, contentDisposition, exportPage } from "@/lib/agents/exporter";
import { contentDown, notFound } from "@/lib/agents/respond";
import { trackAfter } from "@/lib/agents/track";
import { docxAllowed } from "@/lib/agents/page-twins";
import { EXPORT_FORMATS, type ExportFormat } from "@/lib/agents/twin";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ format: string }> }) {
  const { format } = await ctx.params;
  if (!(EXPORT_FORMATS as readonly string[]).includes(format)) return notFound();
  const f = format as ExportFormat;
  const url = new URL(req.url);
  const pagePath = cleanPagePath(url.searchParams.get("path"));
  if (!pagePath) return notFound();
  // r8 G3: Word only under the configured prefixes (philosopher items); elsewhere there is no such file.
  if (f === "docx" && !docxAllowed(pagePath)) return notFound();
  const copy = f === "md" && url.searchParams.get("copy") === "1";
  let result: ReturnType<typeof exportPage>;
  try {
    result = exportPage(f, pagePath);
  } catch (err) {
    return contentDown(`export ${f}`, err);
  }
  if (!result) return notFound();
  await trackAfter(req, copy ? "export-md-copy" : (`export-${f}` as const), result.doc.path);
  const body = typeof result.body === "string" ? result.body : new Uint8Array(result.body);
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": result.type,
      "content-disposition": contentDisposition(result.doc, f, copy),
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff",
    },
  });
}
