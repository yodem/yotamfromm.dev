// GET /api/md/<page path>[?as=txt] (r6 G26, r8 G3): the Markdown (or plain-text) twin of a public page. Public URLs are "<page>.md" and
// "<page>/index.md" ("/index.md" for the home), rewritten here (the rewrite is requested in the r6 report).
// Only public routes resolve (published content only); anything else is a 404. Every fetch is counted (G28).
import { resolvePage } from "@/lib/agents/markdown";
import { contentDown, MARKDOWN_TYPE, PLAIN_TYPE, notFound, textResponse } from "@/lib/agents/respond";
import { trackAfter } from "@/lib/agents/track";
import { textTwin } from "@/lib/agents/text";
import { TWIN_FORMAT_HEADER, pagePathOfMarkdown } from "@/lib/agents/twin";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const pagePath = pagePathOfMarkdown(path ?? []);
  if (!pagePath) return notFound();
  let doc: ReturnType<typeof resolvePage>;
  try {
    doc = resolvePage(pagePath);
  } catch (err) {
    return contentDown("md twin", err);
  }
  if (!doc) return notFound();
  // r8 G3: "<page>.txt" reaches this route as ?as=txt (src/proxy.ts rewrites it); counted as a twin fetch.
  const asText = new URL(req.url).searchParams.get("as") === "txt" || req.headers.get(TWIN_FORMAT_HEADER) === "txt";
  await trackAfter(req, "md", doc.path);
  return asText ? textResponse(textTwin(doc), PLAIN_TYPE, doc.path) : textResponse(doc.markdown, MARKDOWN_TYPE, doc.path);
}
