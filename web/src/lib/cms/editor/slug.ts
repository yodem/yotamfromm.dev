// Slug auto-generation for new entries: a Hebrew or English title → a URL slug that matches SLUG_RE
// (^[a-z0-9][a-z0-9-]{0,80}$). Hebrew is transliterated letter by letter (no vowels are guessed), niqqud and
// cantillation are dropped, everything else becomes a hyphen. Pure and client-safe.
import { SLUG_RE } from "./fields";

const HEBREW: Record<string, string> = {
  א: "a", ב: "b", ג: "g", ד: "d", ה: "h", ו: "v", ז: "z", ח: "ch", ט: "t", י: "y", כ: "k", ך: "k", ל: "l", מ: "m",
  ם: "m", נ: "n", ן: "n", ס: "s", ע: "a", פ: "p", ף: "f", צ: "tz", ץ: "tz", ק: "k", ר: "r", ש: "sh", ת: "t",
};

const MAX = 60;

export function slugify(title: string): string {
  const latin = title
    .normalize("NFKD")
    .replace(/[֑-ׇ]/g, "") // niqqud and cantillation
    .replace(/[̀-ͯ]/g, "") // Latin accents
    .replace(/[׳״'"`]/g, "")
    .replace(/[א-ת]/g, (c) => HEBREW[c] ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (latin.length <= MAX) return latin;
  const cut = latin.slice(0, MAX);
  const at = cut.lastIndexOf("-");
  return (at > MAX / 2 ? cut.slice(0, at) : cut).replace(/-+$/g, "");
}

/** slugify(title), made unique against `taken` with -2, -3 …; "entry-<yyyymmdd>" when the title gives nothing. */
export function suggestSlug(title: string, taken: readonly string[], today: string = new Date().toISOString().slice(0, 10)): string {
  const base = slugify(title) || `entry-${today.replace(/-/g, "")}`;
  const set = new Set(taken);
  if (!set.has(base)) return base;
  for (let n = 2; n < 1000; n++) {
    const s = `${base.slice(0, MAX - 4)}-${n}`;
    if (!set.has(s)) return s;
  }
  return `${base.slice(0, MAX - 9)}-${Date.now().toString(36)}`;
}

export const isSlug = (s: string): boolean => SLUG_RE.test(s);
