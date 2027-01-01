// The two static files the search reads in the browser: /search-index/meta.json (titles and facts) and
// /search-index/text.json (bodies). With trailingSlash on, an address with an extension has no slash.
import { searchMeta, searchText } from "@/lib/search/index-data";

export const dynamic = "force-static";
export const dynamicParams = false;

const PARTS: Record<string, () => unknown> = { "meta.json": searchMeta, "text.json": searchText };

export function generateStaticParams() {
  return Object.keys(PARTS).map((part) => ({ part }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ part: string }> }) {
  const { part } = await params;
  if (!Object.hasOwn(PARTS, part)) return new Response("Not found", { status: 404 });
  return Response.json(await PARTS[part]());
}
