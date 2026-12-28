import { FEEDS, isFeed, renderFeed } from "@/lib/rss";

export const dynamic = "force-static";
export const dynamicParams = false;

// `[feed]` is "all.xml" or "<mode>.xml" (a segment can't mix a parameter with a literal suffix).
export function generateStaticParams() {
  return FEEDS.map((f) => ({ feed: `${f}.xml` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ feed: string }> }) {
  const { feed } = await params;
  const name = feed.replace(/\.xml$/, "");
  if (!feed.endsWith(".xml") || !isFeed(name)) return new Response("Not found", { status: 404 });
  return new Response(renderFeed(name), { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
