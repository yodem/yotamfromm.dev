// The Markdown twin of every public page (r6 G26). A page "/a/b/" has the twin "/a/b.md" (also served as
// "/a/b/index.md"); the home "/" has "/index.md". The twins are served by app/api/md/[...path]/route.ts, reached
// through a rewrite (`/:path*.md` → `/api/md/:path*`, see the request in the r6 report). Pure functions only: no
// content is read here, so the client export panel can import them too.

/** "/philosopher/posts/x/" → "/philosopher/posts/x.md"; "/" → "/index.md". Query and hash are dropped. */
export function markdownPath(pagePath: string): string {
  const clean = pagePath.split(/[?#]/)[0] || "/";
  const trimmed = clean.replace(/\/+$/, "");
  return trimmed === "" ? "/index.md" : `${trimmed.startsWith("/") ? "" : "/"}${trimmed}.md`;
}

/**
 * The page a twin request names, or null when the shape is wrong. Accepts "/a/b.md", "/a/b/index.md", "/index.md"
 * and the rewritten segments ("a/b", "a/b/index", "index", with or without a trailing ".md"). Segments that try to
 * climb ("..") or carry a backslash or NUL are refused; the caller still checks the result against the public routes.
 */
export function pagePathOfMarkdown(input: string | string[]): string | null {
  const raw = Array.isArray(input) ? input.join("/") : input;
  let s: string;
  try {
    s = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (/[\\\0]/.test(s)) return null;
  s = s.replace(/^\/+/, "").replace(/\.(md|txt)$/i, "").replace(/\/+$/, "");
  const parts = s.split("/").filter(Boolean);
  if (parts.some((p) => p === "." || p === "..")) return null;
  if (parts[parts.length - 1] === "index") parts.pop();
  if (parts.length === 0) return "/";
  return `/${parts.join("/")}/`;
}

/** The metadata fragment for a page's <link rel="alternate" type="text/markdown">: merge into `alternates.types`. */
export function markdownAlternate(pagePath: string): Record<"text/markdown", string> {
  return { "text/markdown": markdownPath(pagePath) };
}

/** The export routes (app/api/export/[format]); `path` is the page path. */
export const EXPORT_FORMATS = ["md", "pdf", "docx"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
export const exportUrl = (format: ExportFormat, pagePath: string, opts: { copy?: boolean } = {}): string =>
  `/api/export/${format}/?path=${encodeURIComponent(pagePath)}${opts.copy ? "&copy=1" : ""}`;

/** "/philosopher/posts/x/" → "/philosopher/posts/x.txt"; "/" → "/index.txt". The plain-text twin (r8 G3). */
export function textPath(pagePath: string): string {
  return markdownPath(pagePath).replace(/\.md$/, ".txt");
}

/** Set by src/proxy.ts on a "<page>.txt" rewrite: the API route answers with the plain-text twin (r8 G3). */
export const TWIN_FORMAT_HEADER = "x-twin-format";
