import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { themeScript } from "./src/app/theme-script";
import { entryScript } from "./src/app/entry-script";
import { LEGACY_REDIRECTS } from "./src/lib/redirects";
import { createHash } from "node:crypto";
import { LINKER_FONT_ORIGIN, LINKER_STYLE_ORIGIN, SEFARIA_ORIGIN } from "./src/components/sefaria/config";

// r8 D7: the "כתיבה" section became "בלוג", so its route moved from /developer/writing to /developer/blog (308).
const BLOG_REDIRECTS = [
  { source: "/developer/writing", destination: "/developer/blog/", permanent: true as const },
  { source: "/developer/writing/:slug", destination: "/developer/blog/:slug/", permanent: true as const },
];

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// CSP, Report-Only first (spec D-I, Security p.13): it can never block a page, so the inline no-flash theme
// script and Next's own inline bootstrap scripts keep working. The theme script is allowed by hash; Next's
// per-page inline flight scripts are not listed (they differ page by page), so the console may report them
// until a build-time hash step or nonces for /admin replace this. Enforce only after that.
const themeHash = `'sha256-${createHash("sha256").update(themeScript).digest("base64")}'`;
const entryHash = `'sha256-${createHash("sha256").update(entryScript).digest("base64")}'`;
const cspReportOnly = [
  "default-src 'self'",
  // P7: GA4 (gtag.js) loads only after consent and only when NEXT_PUBLIC_GA_ID is set; its hosts are listed so the
  // policy can be enforced later without breaking it.
  // H4-15: the Sefaria Linker (philosopher and together pages) loads its script from, and calls the API on, one host.
  `script-src 'self' ${themeHash} ${entryHash} https://www.googletagmanager.com ${SEFARIA_ORIGIN}`,
  // H4-15: the linker's popup styles @import Google Fonts (stylesheet + font files); no iframe, its logo is data:.
  `style-src 'self' 'unsafe-inline' ${LINKER_STYLE_ORIGIN}`,
  "img-src 'self' data: https://lh3.googleusercontent.com https://avatars.githubusercontent.com https://*.google-analytics.com https://www.googletagmanager.com",
  `font-src 'self' ${LINKER_FONT_ORIGIN}`,
  `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com ${SEFARIA_ORIGIN}`,
  "media-src 'self'",
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
  // Enforced right away: these three cannot break rendering.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Which version is live: the home page names the commit Vercel built it from (scripts/live-check.sh reads it).
// Unset off Vercel, and then there is no header.
const siteCommit = process.env.VERCEL_GIT_COMMIT_SHA;
const commitHeaders = siteCommit ? [{ source: "/", headers: [{ key: "x-site-commit", value: siteCommit }] }] : [];

const nextConfig: NextConfig = {
  // Default ".next". The Playwright stub server runs a copy of the build from NEXT_DIST_DIR, because two servers that
  // share one build folder also share its on-disk page cache (an editor revalidation on one would leak into the other).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  // global-not-found.tsx: the Hebrew 404 inside the site's shell (the app has one root layout per mode group).
  // authInterrupts: forbidden() answers a real HTTP 403 (admin pages, for a signed-in user who is not the admin).
  experimental: { globalNotFound: true, authInterrupts: true },
  // The local test database is WASM and is never bundled; it only loads when E2E_STUB=1 (never on Vercel).
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "*": ["node_modules/@electric-sql/**"] },
  // Routes that read content/items at request time (the comments API validates the slug; the digest, the newsletter
  // panel and the admin editor list items). Without these the files are missing on Vercel: comments 404 and the
  // weekly digest is silently empty.
  outputFileTracingIncludes: {
    // The search index files are static, and an admin save revalidates everything, so they are rebuilt at request time.
    "/search-index/[part]": ["./content/items/**", "./content/tags.json", "./content/labels.json"],
    "/api/comments": ["./content/items/**", "./content/tags.json"],
    "/api/views": ["./content/items/**", "./content/tags.json"],
    "/api/comments/[id]": ["./content/items/**", "./content/tags.json"],
    "/api/cron/digest": ["./content/items/**", "./content/tags.json"],
    // publicRoutes() also lists the "How I work" component pages.
    "/api/cron/indexing": ["./content/items/**", "./content/tags.json", "./content/how-i-work/**", "./content/how-i-work.json"],
    "/api/newsletter/subscribe": ["./content/items/**", "./content/tags.json"],
    "/api/admin/newsletter": ["./content/items/**", "./content/tags.json"],
    "/api/admin/items": ["./content/items/**", "./content/tags.json", "./scripts/safety-patterns.txt"],
    // Live editing: the entry save and preview routes run the CMS (labels, CV facts, topics) and the publish gate.
    "/api/admin/entries": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/api/admin/entries/preview": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/admin": ["./content/items/**", "./content/tags.json"],
    "/admin/newsletter": ["./content/items/**", "./content/tags.json"],
    "/admin/content": ["./content/items/**", "./content/tags.json"],
    "/admin/content/item": ["./content/items/**", "./content/tags.json"],
    // R6 G23: the CMS (collection lists, the entry editor, bulk actions, media) reads items, labels, CV facts and topics.
    "/admin/content/[collection]": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/admin/content/[collection]/[id]": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/admin/content/[collection]/new": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/topics.yaml"],
    "/admin/media": ["./content/items/**", "./content/tags.json"],
    "/api/admin/media": ["./scripts/safety-patterns.txt"],
    "/api/admin/cms/bulk": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/api/admin/cms/list": ["./content/items/**", "./content/tags.json", "./content/labels.json", "./content/cv-facts.json", "./content/topics.yaml"],
    // R6 G25: the CV PDF reads the project items at request time.
    "/api/cv/pdf": ["./content/items/**", "./content/tags.json", "./content/cv-facts.json"],
    // E1: the topic backlog is read at request time; without it readTopics() would quietly show an empty backlog.
    "/admin/topics": ["./content/topics.yaml"],
    "/api/admin/topics": ["./content/topics.yaml", "./scripts/safety-patterns.txt"],
    "/api/admin/topics/[id]": ["./content/topics.yaml", "./scripts/safety-patterns.txt"],
  },
  // R3: /between/* → /together/* (308), and the old between feed → the together feed.
  // R6 G26: "<page>.md" is the Markdown twin of every public page; app/api/md serves it (lib/agents/twin.ts).
  async rewrites() {
    return [{ source: "/:path*.md", destination: "/api/md/:path*" }];
  },
  async redirects() {
    return [...LEGACY_REDIRECTS, ...BLOG_REDIRECTS];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...commitHeaders,
      // Admin and every API answer: never cached, never indexed.
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default withNextIntl(nextConfig);
