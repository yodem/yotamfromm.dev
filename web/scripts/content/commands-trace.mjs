#!/usr/bin/env node
// Command trace for a developer page (r12, R-DW-05): every line of a shell block (bash, sh, shell, zsh, console) and of a
// prompt block must appear in one of the source files (whitespace-normalised substring), so a writer cannot invent a
// command or a prompt. A leading "$ " prompt mark and comment lines are ignored; a line holding a <placeholder> is
// exempt (the reader fills it in). Other languages (json, js, text, ...) are not checked.
//   node web/scripts/content/commands-trace.mjs <page.md> <source>...
// exit 0: every line traced   exit 1: untraced lines (printed)   exit 2: usage or input error
import { readFile } from "node:fs/promises";
import { remark } from "remark";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CHECKED = new Set(["bash", "sh", "shell", "zsh", "console", "prompt"]);
const squash = (s) => s.replace(/\s+/g, " ").trim();

export function codeLines(md) {
  // the same Markdown grammar the site renders with (remark): indented fences, longer closing fences and an unclosed
  // fence at the end are all code blocks there, so they are checked here (review r12 round 2)
  const out = [];
  const walk = (node) => {
    if (node.type === "code") {
      const lang = (node.lang ?? "").toLowerCase();
      if (CHECKED.has(lang)) {
        for (const raw of node.value.split("\n")) {
          let line = squash(raw);
          if (lang !== "prompt") {
            if (line.startsWith("#")) continue;
            line = line.replace(/^\$ /, "");
          }
          if (line) out.push(line);
        }
      }
    }
    for (const c of node.children ?? []) walk(c);
  };
  walk(remark().parse(md));
  return out;
}

export function untracedLines(md, sources) {
  const hay = sources.map(squash);
  return codeLines(md).filter((l) => !/<[^<>\s][^<>]*>/.test(l) && !hay.some((h) => h.includes(l)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [file, ...srcFiles] = process.argv.slice(2);
  if (!file || !srcFiles.length) { console.error("usage: commands-trace.mjs <page.md> <source>..."); process.exit(2); }
  let md, srcs;
  try {
    md = await readFile(file, "utf8");
    srcs = await Promise.all(srcFiles.map((f) => readFile(f, "utf8")));
  } catch (e) { console.error(String(e)); process.exit(2); }
  const bad = untracedLines(md, srcs);
  console.log(JSON.stringify({ file, lines: codeLines(md).length, untraced: bad, pass: bad.length === 0 }));
  process.exit(bad.length ? 1 : 0);
}
