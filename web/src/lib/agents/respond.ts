// The text responses of the agent endpoints (r6 G26): UTF-8, never cached (every fetch must reach the server to be
// counted, G28), not indexed as duplicates of the HTML pages, and with the HTML page as the canonical link.
import { absolute } from "./markdown";

export const MARKDOWN_TYPE = "text/markdown; charset=utf-8";
export const PLAIN_TYPE = "text/plain; charset=utf-8";

/** Percent-encodes only the non-ASCII runs, so an already-encoded URL is left as it is. */
export const encodeNonAscii = (url: string): string => url.replace(/[^\x00-\x7f]+/g, (run) => encodeURIComponent(run));

export function textResponse(body: string, type: string, canonicalPath?: string): Response {
  const headers: Record<string, string> = {
    "content-type": type,
    "cache-control": "no-store",
    "x-robots-tag": "noindex",
    "x-content-type-options": "nosniff",
  };
  // A header value must be bytes 0-255: a Hebrew path (tags, Hebrew slugs) is percent-encoded, or the Response
  // constructor throws and the twin answers 500 (Search Console "Server error (5xx)", 2026-11-09).
  if (canonicalPath) headers.link = `<${encodeNonAscii(absolute(canonicalPath))}>; rel="canonical"`;
  return new Response(body, { status: 200, headers });
}

export const notFound = (): Response =>
  new Response("Not found\n", { status: 404, headers: { "content-type": PLAIN_TYPE, "cache-control": "no-store" } });

/** A malformed content file makes getPublished() throw: a retryable 503 with a one-line log, never a 500. */
export function contentDown(where: string, err: unknown): Response {
  console.error(`${where}: content unavailable (${err instanceof Error ? err.name : "unknown"})`);
  return new Response("Unavailable\n", { status: 503, headers: { "content-type": PLAIN_TYPE, "cache-control": "no-store" } });
}
