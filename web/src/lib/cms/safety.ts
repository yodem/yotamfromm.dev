// The safety gate for every admin write of typed text (saves, drafts included, topics, upload names) and for bulk
// publish: the same patterns as scripts/safety-check.sh
// (scripts/safety-patterns.txt, grep -E, case-insensitive). Fails closed: a missing or unreadable pattern file, or
// a pattern JavaScript cannot compile, blocks every such write rather than letting one through unchecked.
import fs from "node:fs";
import path from "node:path";

export const safetyPatternsFile = (): string =>
  process.env.SAFETY_PATTERNS_FILE ?? path.join(process.cwd(), "scripts", "safety-patterns.txt");

/** POSIX bracket classes that grep -E knows and JavaScript does not. */
const POSIX: Record<string, string> = { "[[:space:]]": "\\s", "[[:digit:]]": "\\d", "[[:alpha:]]": "[A-Za-z]", "[[:alnum:]]": "[A-Za-z0-9]" };
/** The same classes nested inside a larger bracket, e.g. [^<$[:space:]] (r12). */
const NESTED: Record<string, string> = { "[:space:]": "\\s", "[:digit:]": "\\d", "[:alpha:]": "A-Za-z", "[:alnum:]": "A-Za-z0-9" };

export function compilePatterns(text: string): RegExp[] | null {
  const out: RegExp[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    let src = line;
    for (const [k, v] of Object.entries(POSIX)) src = src.split(k).join(v);
    for (const [k, v] of Object.entries(NESTED)) src = src.split(k).join(v);
    try {
      out.push(new RegExp(src, "i"));
    } catch {
      return null; // fail closed
    }
  }
  return out.length ? out : null;
}

export type SafetyVerdict = { ok: true } | { ok: false; pattern: string };

export const safetyAllowFile = (): string =>
  process.env.SAFETY_ALLOW_FILE ?? path.join(process.cwd(), "scripts", "safety-allow.txt");

/** The exact lines (trimmed) let through although a pattern matches them: reader placeholders on public pages (r12). */
export function parseAllow(text: string): Set<string> {
  return new Set(text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")));
}

/** The allowlist; missing or unreadable means none (fails closed: nothing extra passes). */
export function loadAllow(): Set<string> {
  try {
    return parseAllow(fs.readFileSync(safetyAllowFile(), "utf8"));
  } catch {
    return new Set();
  }
}

/**
 * Checks text that is about to be written or published. `patterns` null (unloadable) is a failure. Line by line, as grep -E
 * reads the same patterns in the shell scans; a line whose trimmed text is exactly an allowlist entry is skipped.
 */
export function checkSafety(text: string, patterns: RegExp[] | null, allow: Set<string> = loadAllow()): SafetyVerdict {
  if (!patterns) return { ok: false, pattern: "(patterns unavailable)" };
  // an allowlisted line is blanked, never skipped as a whole text: the rest is scanned line by line (as grep does) and
  // also as one text, so a key and its value split across lines are still caught (review round 4)
  const kept = text.split(/\r?\n/).map((line) => (allow.has(line.trim()) ? "" : line));
  for (const line of [...kept, kept.join("\n")]) for (const p of patterns) if (p.test(line)) return { ok: false, pattern: p.source };
  return { ok: true };
}

/** A field and the text the repo already holds for it. */
export type Written = [next: string, stored: string | undefined];
const plain = (s: string) => s.replace(/\r\n?/g, "\n").trim();

/** The fields that a save would change: text the repo already holds adds nothing, and must not stop a take-down. */
export const changedText = (fields: Written[]): string =>
  fields.filter(([next, stored]) => plain(next) !== plain(stored ?? "")).map(([next]) => next).join("\n");

/**
 * A slug or file name as the gate reads it. Words such as "desk-" and "task-" end in "sk-", which the key pattern takes
 * for the start of a key, so that hyphen is read as a space; a name or a part of it that starts with "sk-" is kept.
 */
export const nameText = (name: string): string => name.replace(/([a-z0-9])sk-/gi, "$1sk ");

export function loadPatterns(): RegExp[] | null {
  try {
    return compilePatterns(fs.readFileSync(safetyPatternsFile(), "utf8"));
  } catch {
    return null;
  }
}
