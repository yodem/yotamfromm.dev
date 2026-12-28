// Export the public site from an already-running `next start` into a static folder.
// Usage: node scripts/export-public.mjs <baseUrl> <outDir>
//   e.g. node scripts/export-public.mjs http://127.0.0.1:3217 ../export/out
// Route list: /sitemap.xml (derived from the content in src/lib/routes.ts; it includes "/"), plus the RSS feeds.
// v3: Hebrew only, no locale prefix. Writes <outDir>/<route>/index.html, copies .next/static to
// <outDir>/_next/static and public/ into <outDir>, then writes <outDir>/../design/routes.json.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [baseArg, outArg] = process.argv.slice(2);
if (!baseArg || !outArg) {
  console.error("usage: export-public.mjs <baseUrl> <outDir>");
  process.exit(2);
}
const base = baseArg.replace(/\/+$/, "");
const out = resolve(outArg);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

async function get(path) {
  const res = await fetch(base + path, { redirect: "manual" });
  if (res.status !== 200) throw new Error(`GET ${path} -> ${res.status}`);
  return res;
}

function write(rel, data) {
  const f = join(out, rel);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, data);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// 1. Routes from the sitemap (one source of truth), origin stripped.
const sitemap = await (await get("/sitemap.xml")).text();
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
if (routes.length < 20) throw new Error(`sitemap lists only ${routes.length} routes`);

let pages = 0;
for (const route of routes) {
  const html = await (await get(route)).text();
  write(`${route.replace(/^\//, "")}index.html`, html);
  pages++;
}

// 2. RSS feeds (files, so a static server sends the XML type).
const feeds = ["all", "developer", "together", "philosopher"].map((f) => `/rss/${f}.xml`);
for (const feed of feeds) write(feed.replace(/^\//, ""), await (await get(feed)).text());

// 4. robots + sitemap
write("robots.txt", await (await get("/robots.txt")).text());
write("sitemap.xml", sitemap);

// 5. Static assets
const staticDir = join(root, ".next", "static");
if (!existsSync(staticDir)) throw new Error(`missing ${staticDir}: run npm run build first`);
cpSync(staticDir, join(out, "_next", "static"), { recursive: true });
if (existsSync(join(root, "public"))) cpSync(join(root, "public"), out, { recursive: true });

// 6. Slugs for the design drift evaluator (../design/routes.json next to the out dir)
const first = (prefix) => {
  const hit = routes.find((r) => r.startsWith(`/${prefix}/`) && r !== `/${prefix}/`);
  return hit ? hit.slice(`/${prefix}/`.length).replace(/\/$/, "") : undefined;
};
const slugs = {
  "developer/blog": first("developer/blog"),
  "developer/projects": first("developer/projects"),
  "together/posts": first("together/posts"),
  "philosopher/posts": first("philosopher/posts"),
  "philosopher/articles": first("philosopher/articles"),
};
// Round 2: a section may have nothing published yet (every philosopher and together item is a draft). The drift
// evaluator then skips that page; the export itself is complete either way.
for (const [k, v] of Object.entries(slugs)) {
  if (!v) {
    console.warn(`export-public: no published route for ${k} (skipped in routes.json)`);
    delete slugs[k];
  }
}
const designDir = join(out, "..", "design");
mkdirSync(designDir, { recursive: true });
writeFileSync(join(designDir, "routes.json"), JSON.stringify({ slugs }, null, 2) + "\n");

console.log(`exported ${pages} pages, ${feeds.length} feeds to ${out}; routes.json: ${JSON.stringify(slugs)}`);
