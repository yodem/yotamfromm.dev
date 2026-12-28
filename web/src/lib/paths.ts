// Small path and formatting helpers. Site paths have no locale prefix and end with a slash (trailingSlash: true).

/** "/developer/blog/" from "developer/blog"; "/" from "". */
export function sp(sub = ""): string {
  const clean = sub.replace(/^\/+|\/+$/g, "");
  return clean ? `/${clean}/` : "/";
}

export function formatDate(iso: string, locale = "he"): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
}

/** The prose of a markdown body: fenced code blocks (``` or ~~~, closed or running to the end) and table rows removed. */
export function proseOf(body: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of body.split("\n")) {
    const m = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && line.trim() === m[1]) fence = null;
      continue;
    }
    if (m) {
      fence = m[1];
      continue;
    }
    if (/^\s*\|/.test(line)) continue; // a table row (header, divider or body)
    out.push(line);
  }
  return out.join("\n");
}

/** Words of prose in a markdown body (code blocks and tables do not count). */
export const proseWords = (body: string): number => proseOf(body).split(/\s+/).filter(Boolean).length;

/** Reading speed for every reading-time estimate on the site (r13: 240, up from 200; Yotam found the times long). */
export const WORDS_PER_MINUTE = 240;

/** Rough reading time in whole minutes (>= 1), from the prose only: a page full of commands does not read slower. */
export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(proseWords(body) / WORDS_PER_MINUTE));
}
