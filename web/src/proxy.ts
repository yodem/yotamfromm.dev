import { NextResponse, type NextRequest } from "next/server";
import { commentsEnabled } from "./lib/comments/config";
import { viewsEnabled } from "./lib/views/config";
import { TWIN_FORMAT_HEADER, textPath } from "./lib/agents/twin";
import { agentLinkHeader } from "./lib/seo/jsonld";
import { SITE_PATH_HEADER } from "./components/errors/copy";
import { isSearchPath } from "./lib/search/paths";

// v3 is Hebrew only with no locale prefix, so the proxy no longer routes locales (see src/i18n/routing.ts).
// No auth import here: Auth.js throws MissingSecret (a 500) when AUTH_SECRET is unset, and the proxy is not an
// auth boundary anyway (every admin page and route re-checks).
// r8 G3: "<page>.txt" is the plain-text twin of a page. The files that really are .txt are left alone.
const REAL_TXT = new Set(["/llms.txt", "/llms-full.txt", "/robots.txt"]);

export default function proxy(_req: NextRequest) {
  const { pathname } = _req.nextUrl;
  // The IndexNow key file: exactly /<INDEXNOW_KEY>.txt, before the twin branch below would claim it. A plain URL, not
  // nextUrl.clone(), for the same trailing-slash reason as the twin rewrite.
  const indexNowKey = process.env.INDEXNOW_KEY?.trim();
  if (indexNowKey && pathname === `/${indexNowKey}.txt`) return NextResponse.rewrite(new URL("/indexnow-key/", _req.url));
  if (pathname.endsWith(".txt") && !REAL_TXT.has(pathname) && !pathname.startsWith("/api/")) {
    // A plain URL, not nextUrl.clone(): NextURL normalises the trailing slash, and with trailingSlash on a slash-less
    // API path is redirected and the twin came back as Markdown (r8 review).
    const url = new URL(`/api/md/${pathname.slice(1, -4) || "index"}/?as=txt`, _req.url);
    // The handler sees the original URL's query, not the rewrite's, so the format also travels as a request header.
    const headers = new Headers(_req.headers);
    headers.set(TWIN_FORMAT_HEADER, "txt");
    return NextResponse.rewrite(url, { request: { headers } });
  }
  // The requested path travels to global-not-found as a request header, so a 404 under /philosopher/ (no route owns
  // it, so Next renders global-not-found) can still show that section's error page (2026-11-03).
  const reqHeaders = new Headers(_req.headers);
  reqHeaders.set(SITE_PATH_HEADER, pathname);
  const res = NextResponse.next({ request: { headers: reqHeaders } });
  // Lets the (static) page learn whether comments are switched on, without a failing API request.
  if (commentsEnabled()) res.headers.set("x-comments", "1");
  // The same for view counts (P6): ViewCount asks the page (HEAD) before it calls /api/views.
  if (viewsEnabled()) res.headers.set("x-views", "1");
  // r7 O8: announce the page's Markdown twin and /llms.txt in the HTTP headers, not only in the HTML.
  // r8 G3: and its plain-text twin.
  // Pages only: a dotted path (a twin itself, "/philosopher/x.md") would announce "/philosopher/x.md.md", whose answer
  // announces "x.md.md.md", an endless chain of junk URLs for crawlers (Search Console, 2026-11-09).
  // The search pages have no twin.
  if (!/\.[^/]*$/.test(pathname) && !isSearchPath(pathname)) {
    res.headers.set("Link", `${agentLinkHeader(pathname)}, <${textPath(pathname)}>; rel="alternate"; type="text/plain"`);
  }
  return res;
}

export const config = {
  // The section prefixes are listed again so a missing dotted URL inside a section (/developer/missing.html) still
  // gets SITE_PATH_HEADER and its section's 404; the first entry skips every dotted path (2026-11-03 review follow-up).
  matcher: [
    "/((?!api|admin|rss|_next|_vercel|.*\\..*).*)",
    "/:path*.txt",
    "/developer/:path*",
    "/philosopher/:path*",
    "/together/:path*",
  ],
};
