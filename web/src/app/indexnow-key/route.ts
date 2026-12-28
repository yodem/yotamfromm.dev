import { INDEXNOW_KEY_RE } from "@/lib/seo/indexnow";

export const dynamic = "force-dynamic";

/** The IndexNow key file. The proxy maps /<INDEXNOW_KEY>.txt here; 404 when the key is unset or malformed. */
export function GET() {
  const key = process.env.INDEXNOW_KEY?.trim() ?? "";
  if (!INDEXNOW_KEY_RE.test(key)) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
