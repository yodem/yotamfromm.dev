#!/usr/bin/env node
// Prose-shape gate for an item body: is it written as flowing paragraphs, or as a stack of blocks? Counts the
// blocks outside fenced code (headings, list items, tables, quotes, bold labels), the prose share of the words,
// dashes and the Hebrew filler phrases of academic-writer's anti-AI reference (write/references/anti-ai-patterns-hebrew.md).
//   node web/scripts/content/prose-shape.mjs <item.md>...      prints one JSON report per file
// exit 0: every file passed   exit 1: a file failed (see `fails`)   exit 2: usage or input error
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const LIMITS = { headings: 4, listItems: 5, tables: 1, quotes: 0, boldLabels: 0, dashes: 0, minParagraphs: 4, minProseShare: 0.75 };
// r12 (R-DW-09): an English developer page (frontmatter `lang: en`) teaches with steps, quoted rules and more sections, and
// keeps to the reference post's length band (1,200 to 3,000 words of prose); the Hebrew limits stay for Hebrew pages
export const LIMITS_EN = { headings: 10, listItems: 12, tables: 3, quotes: 6, boldLabels: 10, dashes: 0, minParagraphs: 20, minProseShare: 0.75, minProseWords: 1200, maxProseWords: 3000 };
export const BANNED_EN = ["delve", "seamless", "robust", "leverage", "game-changer", "in today's", "it's not just", "unlock", "tapestry", "testament to", "navigate the"];

export const BANNED = [
  "חשוב לציין", "ראוי להדגיש", "יש לציין", "אין ספק", "כפי שידוע", "מובן מאליו", "יתרה מכך", "זאת ועוד", "בהקשר זה",
  "מצד אחד", "לא רק", "פריצת דרך", "מהפכני", "חסר תקדים", "ייחודי במינו", "ניתן לראות כי", "בכך ניתן לראות", "ומכאן עולה",
  "כפי שראינו", "כפי שתואר לעיל", "בשורה התחתונה", "game-changer", "מעקות", "מסע", "צלילה לעומק",
];

const words = (s) => s.split(/\s+/).filter(Boolean).length;

export function proseShape(md) {
  // quoted or not, with a comment, CRLF or LF: the same frontmatter the content loader reads (review r12 round 2)
  const front = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(md)?.[1] ?? "";
  const en = /^lang:\s*["']?en["']?\s*(#.*)?\r?$/m.test(front);
  const L = en ? LIMITS_EN : LIMITS;
  const body = md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const lines = [];
  let fenced = false;
  for (const l of body.split("\n")) {
    if (/^\s*```/.test(l)) { fenced = !fenced; continue; }
    if (!fenced) lines.push(l);
  }
  const c = { headings: 0, listItems: 0, tables: 0, quotes: 0, boldLabels: 0, dashes: 0, paragraphs: 0 };
  let proseWords = 0, allWords = 0, inTable = false;
  for (const l of lines) {
    const t = l.trim();
    if (!t) { inTable = false; continue; }
    const n = words(t);
    allWords += n;
    if (/^#{1,6}\s/.test(t)) c.headings++;
    else if (/^([-*+]|\d+[.)])\s/.test(t)) c.listItems++;
    else if (t.startsWith("|")) { if (!inTable) c.tables++; inTable = true; continue; }
    else if (t.startsWith(">")) c.quotes++;
    else if (/^\*\*[^*]+\*\*\s*[:：]/.test(t) || /^\*\*[^*]+[:：]\*\*/.test(t)) c.boldLabels++;
    else { c.paragraphs++; proseWords += n; }
    inTable = false;
  }
  const text = lines.join("\n");
  c.dashes = (text.match(/—|\s–\s/g) ?? []).length;
  const banned = en ? BANNED_EN.filter((p) => new RegExp(`\\b${p}`, "i").test(text)) : BANNED.filter((p) => text.includes(p));
  const proseShare = allWords ? +(proseWords / allWords).toFixed(2) : 0;
  const fails = [];
  for (const k of ["headings", "listItems", "tables", "quotes", "boldLabels", "dashes"]) if (c[k] > L[k]) fails.push(`${k} ${c[k]} > ${L[k]}`);
  if (c.paragraphs < L.minParagraphs) fails.push(`paragraphs ${c.paragraphs} < ${L.minParagraphs}`);
  if (proseShare < L.minProseShare) fails.push(`proseShare ${proseShare} < ${L.minProseShare}`);
  if (en && proseWords < L.minProseWords) fails.push(`proseWords ${proseWords} < ${L.minProseWords}`);
  if (en && proseWords > L.maxProseWords) fails.push(`proseWords ${proseWords} > ${L.maxProseWords}`);
  if (banned.length) fails.push(`banned: ${banned.join(", ")}`);
  return { ...c, words: allWords, proseWords, proseShare, banned, fails, pass: fails.length === 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error("usage: prose-shape.mjs <item.md>..."); process.exit(2); }
  let ok = true;
  for (const f of files) {
    let md;
    try { md = await readFile(f, "utf8"); } catch { console.error(`cannot read ${f}`); process.exit(2); }
    const r = proseShape(md);
    ok &&= r.pass;
    console.log(JSON.stringify({ file: f, ...r }));
  }
  process.exit(ok ? 0 : 1);
}
