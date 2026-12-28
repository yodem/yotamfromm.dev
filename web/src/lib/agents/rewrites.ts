// The public URLs of the Markdown twins (r6 G26) → the twin route. next.config.ts returns these from
// rewrites().beforeFiles (requested in the r6 report), the way it returns LEGACY_REDIRECTS: before the page routes,
// so "/philosopher/posts/x.md" never reaches the [slug] page. Kept in its own module so a unit test can match them
// with Next's own path matcher without loading the config.
export type Rewrite = { source: string; destination: string };

export const MARKDOWN_REWRITES: Rewrite[] = [
  { source: "/index.md", destination: "/api/md/index" },
  { source: "/:path+/index.md", destination: "/api/md/:path+" },
  { source: "/:path+.md", destination: "/api/md/:path+" },
];

/** The robots.txt lines that point agents at the agent map (requested for app/robots.ts → a route, or appended). */
export const ROBOTS_AGENT_LINES = (site: string): string[] => [
  "# Agents: the site map for language models (llmstxt.org) and every page as Markdown (<page>.md).",
  `# llms.txt: ${site}/llms.txt`,
  `# llms-full.txt: ${site}/llms-full.txt`,
];

/** The sitemap entries for the agent files (requested for app/sitemap.ts). */
export const AGENT_SITEMAP_PATHS = ["/llms.txt", "/llms-full.txt"] as const;
