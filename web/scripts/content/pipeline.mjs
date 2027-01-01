#!/usr/bin/env node
// CLI for the deterministic steps of the /content pipeline (Phase 4). The Claude Code commands in
// .claude/skills/content/phases/*.md call it; every check is an exit code, so no model decides a gate.
//   exit 0: passed / done   exit 1: check failed (see output)   exit 2: usage or input error
// Runs on Node >= 22.18 (built-in type stripping loads the .ts modules). Run from the repo root:
//   node web/scripts/content/pipeline.mjs <command> ...
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { verifyEvidence, extractQuotes, normalizeHebrew } from "./quote-check.ts";
import { applyCiteDecisions, checksFor, paragraphVerdicts } from "./cite-pass.ts";
import { checkThesisVerbatim, thesisFromFile } from "./thesis.ts";
import { checkDeveloperFacts, loadApprovedFacts } from "./fact-check.ts";
import { selectDraftingProvider } from "./provider.ts";
import { buildDraftItem } from "./draft-item.ts";
import { publishCheck } from "./publish-check.ts";
import { itemPathOf, unpublishedLinks } from "./internal-links.ts";
import { diffParagraphs } from "./revise.ts";
import { VOICE_MODES, checkVoiceProfile, readVoiceBook, voiceFile } from "./voice-book.ts";
import { ContentItem, MODES, TagRegistry } from "../../src/lib/schema.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const rel = (p) => path.relative(ROOT, p) || ".";
const abs = (p) => (path.isAbsolute(p) ? p : path.resolve(ROOT, p));
const read = (p) => fs.readFileSync(abs(p), "utf8");
const readJson = (p) => JSON.parse(read(p));
const exists = (p) => fs.existsSync(abs(p));
const out = (x) => console.log(typeof x === "string" ? x : JSON.stringify(x, null, 2));
const deps = { extract: extractQuotes, normalize: (s) => normalizeHebrew(s) };

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error(`usage: node web/scripts/content/pipeline.mjs <command>
  run-dir <slug>                         print (and create) content-runs/<slug>/
  provider                               which drafting provider is active (claude; gemini is off)
  voice-check <mode>                     is voice/<mode>.md a full copy of the voice book (exit 1 if not)
  voice-pull                             copy Yotam's voice book from Trove into voice/<mode>.md
  extract-quotes <draft.md>              list the quotes in a draft, with paragraph and citation
  verify-quotes <evidence.json> [out]    check every evidence entry word for word (Sefaria API, read only)
  cite-pass <draft.md> <results.json> <attempt> [--write]
                                         rewrite-once rule: attempt 0 lists paragraphs to rewrite,
                                         attempt 1 marks the failing ones [NEEDS REVIEW]
  thesis-check <thesis.md> <draft.md>    the captured thesis is in the draft verbatim
  fact-check <draft.md> [repos.json]     every number traces to an approved cv-fact or a repo excerpt
  write-draft <meta.json> <body.md> [--mode <mode> --slug <slug>] [--dry-run] [--overwrite]
                                         write web/content/items/<mode>/<slug>.md as status: draft; --mode and
                                         --slug (required with --overwrite) override meta.json, and --overwrite
                                         only replaces this run's own pipeline draft
  publish-check <slug> [--no-layout]     blockers before Yotam reviews (never changes the item; builds a drafts preview for the layout check)
  revise-diff <before.md> <after.md>     paragraphs Yotam rewrote, deleted or added`);
  process.exit(2);
}

const runDir = (slug) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? "")) usage(`bad slug "${slug}"`);
  return path.join(ROOT, "content-runs", slug);
};

const cvFacts = () => {
  const p = path.join(ROOT, "web/content/cv-facts.json");
  return loadApprovedFacts(fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : undefined);
};

// The draft's page in a browser (playwright.layout.config.ts: a drafts build, 375px and 1280px, overflow and axe).
// Builds the site, so it takes a minute or two; --no-layout skips it and the check stays blocked.
// One run at a time: each build wipes .next-layout. The lock holds the owner's pid; a dead owner's lock is taken over.
function layoutGate(item) {
  const web = path.join(ROOT, "web");
  const lock = path.join(web, ".next-layout.lock");
  try {
    fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  } catch {
    const owner = Number(fs.readFileSync(lock, "utf8"));
    let alive = false;
    try { process.kill(owner, 0); alive = true; } catch (e) { alive = e.code === "EPERM"; } // EPERM: alive, not ours
    if (alive) return { ok: false, detail: `another layout check is running (pid ${owner}); run publish-check again when it ends` };
    fs.writeFileSync(lock, String(process.pid));
  }
  try {
    return runLayout(web, item);
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

function runLayout(web, item) {
  console.error(`layout check: building the draft preview and opening ${item} ...`);
  const r = spawnSync("npx", ["playwright", "test", "-c", "playwright.layout.config.ts"], {
    cwd: web, encoding: "utf8", env: { ...process.env, LAYOUT_ITEM: item }, maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status === 0) return { ok: true };
  const lines = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").split("\n");
  const detail = lines.filter((l) => /^\s+(\d+\)|Error:|Expected|Received|[+-] {2}")/.test(l)).slice(0, 20).map((l) => l.trim()).join(" | ");
  return { ok: false, detail: detail || lines.slice(-15).join(" | ") };
}

const [cmd, ...args] = process.argv.slice(2);
const flag = (f) => args.includes(f);
const pos = args.filter((a) => !a.startsWith("--"));

switch (cmd) {
  case "run-dir": {
    const d = runDir(pos[0]);
    fs.mkdirSync(d, { recursive: true });
    out(rel(d));
    break;
  }
  case "provider": {
    try {
      out(selectDraftingProvider(process.env));
    } catch (e) {
      console.error(String(e.message ?? e));
      process.exit(1);
    }
    break;
  }
  case "voice-check": {
    const mode = pos[0];
    if (!MODES.includes(mode)) usage(`mode must be one of ${MODES.join(", ")}`);
    const p = path.join(ROOT, "voice", `${mode}.md`);
    const r = checkVoiceProfile(mode, fs.existsSync(p) ? fs.readFileSync(p, "utf8") : undefined);
    out(r);
    process.exit(r.populated ? 0 : 1);
  }
  case "voice-pull": {
    const book = readVoiceBook();
    const files = VOICE_MODES.map((mode) => [path.join(ROOT, "voice", `${mode}.md`), voiceFile(mode, book)]); // all built before one is written
    for (const [p, text] of files) {
      if (!checkVoiceProfile(path.basename(p, ".md"), text).populated) throw new Error(`${rel(p)} would not be a full copy; nothing was written`);
      fs.writeFileSync(`${p}.new`, text); // every copy is on the disk before the first one is replaced
    }
    for (const [p, text] of files) {
      const changed = !fs.existsSync(p) || fs.readFileSync(p, "utf8") !== text;
      fs.renameSync(`${p}.new`, p);
      out(`${rel(p)}: ${changed ? "updated" : "unchanged"}`);
    }
    out("This repo is public: read `git diff voice/` before you commit.");
    break;
  }
  case "extract-quotes": {
    if (!pos[0]) usage("draft file required");
    out(extractQuotes(read(pos[0])));
    break;
  }
  case "verify-quotes": {
    if (!pos[0]) usage("evidence file required");
    const entries = readJson(pos[0]);
    if (!Array.isArray(entries)) usage("evidence.json must be an array of entries");
    // A fresh 20s timeout per attempt covers the request and the body read; a timeout is retried like a network error.
    const res = await verifyEvidence(entries, {
      fetch: (u) => fetch(u, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) }),
    });
    if (pos[1]) fs.writeFileSync(abs(pos[1]), JSON.stringify(res, null, 2) + "\n");
    out(res);
    process.exit(res.every((r) => r.verified) ? 0 : 1);
  }
  case "cite-pass": {
    if (pos.length < 3) usage("draft, results and attempt required");
    const attempt = Number(pos[2]);
    if (!Number.isInteger(attempt) || attempt < 0) usage("attempt must be 0 or 1");
    const draftPath = abs(pos[0]);
    const parsed = matter(fs.readFileSync(draftPath, "utf8"));
    const r = applyCiteDecisions(parsed.content, readJson(pos[1]), attempt, deps);
    if (flag("--write") && r.needsReview.length) {
      fs.writeFileSync(draftPath, matter.stringify(`\n${r.markdown}\n`, parsed.data));
    }
    out({ attempt, rewrite: r.rewrite, needsReview: r.needsReview, verdicts: r.verdicts.filter((v) => v.failing) });
    process.exit(r.rewrite.length || r.needsReview.length ? 1 : 0);
  }
  case "thesis-check": {
    if (pos.length < 2) usage("thesis file and draft required");
    const r = checkThesisVerbatim(thesisFromFile(read(pos[0])), matter(read(pos[1])).content);
    out(r);
    process.exit(r.ok ? 0 : 1);
  }
  case "fact-check": {
    if (!pos[0]) usage("draft file required");
    const repos = pos[1] ? readJson(pos[1]) : [];
    const r = checkDeveloperFacts(matter(read(pos[0])).content, cvFacts(), repos);
    out(r);
    process.exit(r.unverified.length ? 1 : 0);
  }
  case "write-draft": {
    // Security reviews of 2026-10-24: mode and slug come from the caller (the weekly job passes the approved run's),
    // never from meta.json, which a model step can write; an overwrite only ever replaces this run's own draft.
    const opt = (name) => {
      const i = args.indexOf(name);
      if (i < 0) return undefined;
      const v = args[i + 1];
      if (v === undefined || v.startsWith("--")) usage(`${name} needs a value`);
      return v;
    };
    const wantMode = opt("--mode");
    const wantSlug = opt("--slug");
    const files = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--mode" && args[i - 1] !== "--slug");
    if (files.length < 2) usage("meta.json and body.md required");
    if ((wantMode === undefined) !== (wantSlug === undefined)) usage("--mode and --slug go together");
    if (flag("--overwrite") && wantMode === undefined) usage("--overwrite needs --mode and --slug");
    if (wantMode !== undefined && !MODES.includes(wantMode)) usage(`mode must be one of ${MODES.join(", ")}`);
    if (wantSlug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(wantSlug)) usage(`bad slug "${wantSlug}"`);
    const meta = readJson(files[0]);
    const pinned = wantMode === undefined ? {} : { mode: wantMode, slug: wantSlug, run: `content-runs/${wantSlug}` };
    const registryFile = path.join(ROOT, "web/content/tags.json");
    if (!fs.existsSync(registryFile)) usage("web/content/tags.json is missing; the tag registry is required to write a draft");
    const registry = TagRegistry.parse(readJson(registryFile));
    let built;
    try {
      built = buildDraftItem({ ...meta, ...pinned, body: read(files[1]) }, ContentItem, registry);
    } catch (e) {
      usage(e instanceof Error ? e.message : String(e));
    }
    let { path: itemPath, markdown } = built;
    const mode = pinned.mode ?? meta.mode;
    const slug = pinned.slug ?? meta.slug;
    const expected = `web/content/items/${mode}/${slug}.md`;
    const itemsDir = path.join(ROOT, "web/content/items");
    const target = path.resolve(ROOT, itemPath);
    if (itemPath !== expected || path.dirname(path.dirname(target)) !== itemsDir) usage(`refusing to write ${itemPath}: expected ${expected}`);
    if (flag("--dry-run")) {
      out(`would write ${itemPath}\n\n${markdown}`);
      break;
    }
    let existing = null;
    try {
      const st = fs.lstatSync(target);
      if (!st.isFile()) usage(`${itemPath} is not a plain file; refusing to replace it`);
      existing = fs.readFileSync(target, "utf8");
    } catch (e) {
      if (e?.code !== "ENOENT") throw e;
    }
    if (existing !== null) {
      if (!flag("--overwrite")) usage(`${itemPath} exists; pass --overwrite to replace it`);
      const { data } = matter(existing);
      const ours = data?.status === "draft" && data?.source?.kind === "pipeline" && data?.source?.ref === `content-runs/${slug}`;
      if (!ours) usage(`${itemPath} is not this run's pipeline draft (status: draft, source: pipeline content-runs/${slug}); refusing to overwrite`);
      // A rewrite of the draft is not a new piece: it keeps the day it was made (an unquoted YAML date parses as a Date).
      const day = data.createdAt ?? data.publishedAt;
      const createdAt = day instanceof Date ? day.toISOString().slice(0, 10) : day;
      const createdApprox = data.createdApprox ?? meta.createdApprox;
      ({ markdown } = buildDraftItem({ ...meta, ...pinned, body: read(files[1]), createdAt, createdApprox }, ContentItem, registry));
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, markdown);
    out(`wrote ${itemPath} (status: draft)`);
    break;
  }
  case "publish-check": {
    function statusByPath() {
      const items = path.join(ROOT, "web/content/items");
      const status = new Map();
      for (const mode of fs.readdirSync(items)) {
        const dir = path.join(items, mode);
        if (!fs.statSync(dir).isDirectory()) continue;
        for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
          const { data: m } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
          status.set(itemPathOf(m.mode || mode, m.type, f.replace(/\.md$/, "")), m.status);
        }
      }
      return status;
    }
    const d = runDir(pos[0]);
    const meta = readJson(path.join(d, "meta.json"));
    const itemPath = path.join(ROOT, "web/content/items", meta.mode, `${pos[0]}.md`);
    if (!fs.existsSync(itemPath)) usage(`${rel(itemPath)} not found; run /content draft first`);
    const { data, content } = matter(fs.readFileSync(itemPath, "utf8"));
    const checks = checksFor(data.mode);
    const j = (f) => (fs.existsSync(path.join(d, f)) ? JSON.parse(fs.readFileSync(path.join(d, f), "utf8")) : undefined);
    const thesisFile = path.join(d, "thesis.md");
    const r = publishCheck({
      item: data,
      body: content,
      thesis: fs.existsSync(thesisFile)
        ? checkThesisVerbatim(thesisFromFile(fs.readFileSync(thesisFile, "utf8")), content)
        : { ok: false },
      evidence: checks.citations ? j("quote-results.json") : undefined,
      recheckQuotes: (body, evidence) => paragraphVerdicts(body, evidence, deps),
      facts: checks.facts ? checkDeveloperFacts(content, cvFacts(), j("repos.json") ?? []) : undefined,
      layout: flag("--no-layout") ? undefined : layoutGate(`${meta.mode}/${pos[0]}`),
      unpublishedLinks: unpublishedLinks(content, itemPathOf(data.mode || meta.mode, data.type, pos[0]), statusByPath()),
    });
    out(r);
    process.exit(r.ready ? 0 : 1);
  }
  case "revise-diff": {
    if (pos.length < 2) usage("before and after files required");
    out(diffParagraphs(matter(read(pos[0])).content, matter(read(pos[1])).content));
    break;
  }
  default:
    usage(cmd ? `unknown command "${cmd}"` : undefined);
}
