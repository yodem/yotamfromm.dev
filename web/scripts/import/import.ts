// Phase 2 content import: Yotam's own material -> draft ContentItems, CV facts and an import report.
//
//   node scripts/import/import.ts build   # manifest + sources/** -> content/items/**, cv-facts.json, import-report.md
//   node scripts/import/import.ts fetch   # (network) refresh sources/religousphilosophy/* from the public site
//
// `build` is deterministic: the same manifest and snapshots give byte-identical output (no clocks, sorted keys and
// lists). It never writes status "published". Drive text can't be fetched from a script here, so the Drive
// snapshots under sources/drive/ were transcribed once through the Google Drive connector; `build` only transforms.
// Single file on purpose: Node runs it with type stripping, and tests import its helpers directly.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { fileURLToPath } from "node:url";
import { createdOnCreate } from "../../src/lib/day.ts";

export const MODES = ["developer", "together", "philosopher"] as const;
export type Mode = (typeof MODES)[number];
type ItemType = "post" | "article" | "study" | "project";

/** Placeholder for items whose date the source does not give. Always paired with the "date-placeholder" flag. */
export const PLACEHOLDER_DATE = "2000-01-01";

/** The small controlled category list the importer assigns from (labels proposal may revise). */
export const CATEGORIES = {
  "judaism-and-technology": "יהדות וטכנולוגיה",
  "medieval-jewish-philosophy": "פילוסופיה יהודית בימי הביניים",
  "modern-jewish-thought": "הגות יהודית מודרנית",
  "bible-and-interpretation": "מקרא ופרשנות",
  kabbalah: "קבלה",
  "jewish-thought-and-society": "הגות וחברה",
  philosophy: "פילוסופיה",
} as const;

// ---------------------------------------------------------------- pure helpers

const shortHash = (s: string): string => crypto.createHash("sha256").update(s).digest("hex").slice(0, 8);

/** ASCII kebab-case slug. Text with no ASCII letters falls back to `<prefix>-<hash>` (stable for the same input). */
export function slugify(input: string, prefix = "item"): string {
  const s = input
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || `${prefix}-${shortHash(input)}`;
}

export interface Stripped {
  text: string;
  removed: string[];
}

const GRADE_LINE = /^\s*(?:ה?ציון(?: סופי)?|grade)\s*[:：\-–]?\s*\d{1,3}\s*(?:\/\s*100)?\s*$/i;
const LECTURER_START = /^\s*(?:הערת|הערות|משוב)\s+(?:ה?מרצה|ה?מתרגל|ה?בודק)/;
const ID_NUMBER = /(?:ת\.?\s?ז\.?|ת["״]ז|מספר זהות|מס['׳] זהות)\s*[:：]?\s*\d{5,9}|\b\d{9}\b/g;

/** Remove grades, lecturer/grader comment blocks and ID numbers. Reports what kinds of things it removed. */
export function stripPrivate(src: string): Stripped {
  const removed = new Set<string>();
  const out: string[] = [];
  let inComment = false;
  for (const line of src.split("\n")) {
    if (inComment) {
      if (line.trim() === "") inComment = false;
      continue;
    }
    if (LECTURER_START.test(line)) {
      removed.add("lecturer-comment");
      inComment = true; // the block and the blank line closing it go; the blank line before it stays
      continue;
    }
    if (GRADE_LINE.test(line)) {
      removed.add("grade");
      continue;
    }
    if (ID_NUMBER.test(line)) {
      ID_NUMBER.lastIndex = 0;
      removed.add("id-number");
      out.push(line.replace(ID_NUMBER, "").replace(/\s+$/, ""));
      continue;
    }
    out.push(line);
  }
  return { text: out.join("\n"), removed: [...removed].sort() };
}

/**
 * Tidy a Google Docs export (markdown, or HTML/docx converted with pandoc to gfm): heading anchors, table-of-contents
 * link lines, embedded images and pandoc's "^([\\[n\\]](#ftntn))" footnotes become plain markdown. Text is untouched.
 */
export function cleanExport(src: string): string {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  for (let line of lines) {
    if (/^\s*>?\s*\[.*\]\(#[^)]*\)\s*$/.test(line)) continue; // TOC entry
    if (/^\s*\[image\d+\]:/.test(line)) continue; // image definition
    line = line
      .replace(/^(#{1,6}\s.*?)\s*\{#[^}]*\}\s*$/, "$1")
      .replace(/!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))/g, "")
      .replace(/\^\(\[\\\[(\d+)\\\]\]\(#ftnt\d+\)\)/g, "[^$1]")
      .replace(/^\[\\\[(\d+)\\\]\]\(#ftnt_ref\d+\)\s*/, "[^$1]: ");
    out.push(/^\s+$/.test(line) ? "" : line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");
}

/** Facebook tracking redirects -> the plain target URL (fbclid dropped). */
export function cleanLinks(src: string): string {
  return src.replace(/https?:\/\/l\.facebook\.com\/l\.php\?u=([^&)\s]+)[^)\s]*/g, (_m, enc: string) => {
    const u = new URL(decodeURIComponent(enc));
    u.searchParams.delete("fbclid");
    return u.toString();
  });
}

const NAME_TOKEN = String.raw`[^\s,.;:()\[\]"״”'׳]+`;
const PERSON = new RegExp(
  String.raw`(?:פרופ(?:['׳]|סור)|ד["״”]ר|Dr\.|Prof\.)\s+${NAME_TOKEN}(?:\s+(?!ו?[מב]?אוניברסיטת(?:\s|$))${NAME_TOKEN})?`,
  "g",
);

/** Titled personal names (Prof./Dr., Hebrew or English) for the private-name review list. */
export function detectPersonNames(text: string): string[] {
  return [...new Set(text.match(PERSON) ?? [])].sort();
}

/** Text that the site's safety gate (scripts/safety-patterns.txt) would reject on publish, plus encoding damage. */
export function contentWarnings(text: string): string[] {
  const w: string[] = [];
  if (/localhost|127\.0\.0\.1/i.test(text)) w.push("safety-pattern:localhost");
  if (/[ÃÂ][\x80-\xBF]|ð[·\x80-\xBF]|�/.test(text)) w.push("encoding-damage");
  return w;
}

export interface CvFactInput {
  text: string;
  cv: string;
  /** The English CV wording; scanned for role words too. */
  original?: string;
  /** Manual override: this fact states a role or title even without a role word. */
  title?: boolean;
}

const ROLE_EN = /\b(?:engineer|developer|lead|tech lead|intern)\b|\bRA\b/i;
const ROLE_HE = /מהנדס|מפתח|מוביל|ראש צוות|מתמחה/;

/** Deterministic CV flags: digits -> number check; role words or the manual flag -> title check; the disputed CV -> source-disputed. */
export function cvFlags(f: CvFactInput): string[] {
  const flags = new Set<string>();
  if (/\d/.test(f.text)) flags.add("number-needs-check");
  if (f.title || ROLE_HE.test(f.text) || ROLE_EN.test(f.original ?? "")) flags.add("title-needs-check");
  if (f.cv === "ai-enablement") flags.add("source-disputed");
  return [...flags].sort();
}

export interface SeriesPost {
  order: number;
  heading: string;
  date?: string;
  title: string;
  body: string;
}

const unescapeMd = (s: string): string => s.replace(/\\([^\w\s])/g, "$1");

/**
 * Split the יהדוטכנולוגיה document into posts. Order comes from the in-text "#N" (the doc's own "פוסט N"
 * labels repeat), the intro is #1, dates only from a "D.M.YY" heading, and parsing stops at "## רעיונות".
 */
export function parseSeries(doc: string): SeriesPost[] {
  const lines = doc.split("\n");
  const posts: { heading: string; body: string[] }[] = [];
  for (const line of lines) {
    if (/^##\s+רעיונות\s*$/.test(line)) break;
    const h3 = /^###\s+(.*\S)\s*$/.exec(line);
    if (h3) {
      posts.push({ heading: h3[1], body: [] });
      continue;
    }
    if (/^#{1,3}(\s|$)/.test(line)) {
      // empty separators ("### ", "## ") and the doc's own top headings end nothing and carry no text
      continue;
    }
    if (posts.length) posts[posts.length - 1].body.push(line);
  }
  return posts
    .map(({ heading, body }) => {
      const text = body.join("\n").replace(/^\s*\n/, "").replace(/\s+$/, "");
      const h = unescapeMd(heading);
      const firstLine = unescapeMd(text.split("\n")[0] ?? "");
      const num =
        /#\s*(\d+)/.exec(h)?.[1] ??
        /יהדוטכנולוגיה\s*#?\s*(\d+)\s*#?/.exec(firstLine)?.[1] ??
        (/^פוסט\s+1\b/.test(h) ? "1" : undefined);
      if (!num) throw new Error(`series: no post number for heading "${heading}"`);
      const dm = /(\d{1,2})\.(\d{1,2})\.(\d{2})\b/.exec(h);
      const date = dm ? `20${dm[3]}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}` : undefined;
      const fromHeading = /#\s*\d+\s*[–-]\s*(.+)$/.exec(h)?.[1];
      const fromBody = /יהדוטכנולוגיה\s*#?\s*\d+\s*#?\s*[–-]\s*(.+)$/.exec(firstLine)?.[1];
      const fromLabel = /^פוסט\s+\d+\s+\d{1,2}\.\d{1,2}\.\d{2}(?:\s+-)?\s+(.+)$/.exec(h)?.[1];
      const sub = (fromHeading ?? fromBody ?? fromLabel)?.replace(/^["“”״]+|["“”״]+$/g, "").trim();
      return {
        order: Number(num),
        heading: h,
        date,
        title: sub ? `יהדוטכנולוגיה #${num} – ${sub}` : `יהדוטכנולוגיה #${num}`,
        body: text,
      };
    })
    .filter((p) => p.body.length > 0)
    .sort((a, b) => a.order - b.order);
}

export interface RscArticle {
  title: string;
  author: string | null;
  published: string | null;
  body: string;
}

/** Pull the markdown body and meta out of a Next.js (RSC flight) page from religousphilosophy.com. */
export function extractRscArticle(html: string): RscArticle {
  const chunks = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)<\/script>/g)].map(
    (m) => JSON.parse(m[1]) as string,
  );
  const flight = Buffer.from(chunks.join(""), "utf8");
  const text = flight.toString("utf8");
  const rows: string[] = [];
  const re = /(?:^|\n|[\]}"])([0-9a-f]+):T([0-9a-f]+),/g;
  for (const m of text.matchAll(re)) {
    const startChar = (m.index ?? 0) + m[0].length;
    const startByte = Buffer.byteLength(text.slice(0, startChar), "utf8");
    rows.push(flight.subarray(startByte, startByte + parseInt(m[2], 16)).toString("utf8"));
  }
  const meta = (prop: string): string | null => {
    const m = new RegExp(`"(?:property|name)":"${prop.replace(/[.:]/g, "\\$&")}","content":("(?:[^"\\\\]|\\\\.)*")`).exec(text);
    return m ? (JSON.parse(m[1]) as string) : null;
  };
  const body = rows.reduce((a, b) => (b.length > a.length ? b : a), "");
  if (!body) throw new Error("no text row in page");
  if (body.trimStart().startsWith('{"@context"')) throw new Error("largest text row is JSON-LD, not the article body");
  return {
    title: (meta("og:title") ?? "").split(" | ")[0].trim(),
    author: meta("article:author"),
    published: meta("article:published_time")?.slice(0, 10) ?? null,
    body: body.replace(/\s+$/, ""),
  };
}

export interface Frontmatter {
  mode: Mode;
  type: ItemType;
  title: string;
  category: string;
  tags: string[];
  publishedAt: string;
  series?: { slug: string; order: number };
  source: { kind: "drive" | "religousphilosophy" | "manual"; ref: string; note?: string };
  abstract?: string;
}

/** Frontmatter as JSON-valued YAML (unambiguous: dates stay strings). Status is always draft, lang always he. */
/** `imageLine`: an existing item's `image: {...}` line (set at integration / by the image pipeline), kept as is. */
/** The status, publishedAt and creation date of an existing item's frontmatter head, however they are quoted (the CMS writes `status: published` unquoted). */
export interface Kept {
  status?: string;
  publishedAt?: string;
  createdAt?: string;
  createdApprox?: boolean;
  /** The source note of an item with an estimated date: it says how the date was estimated. */
  note?: string;
}

export function keptFields(head: string): Kept {
  let data: Record<string, unknown> = {};
  try {
    data = matter(`${head}\n---\n`).data;
  } catch {
    return {};
  }
  const status = data.status === "draft" || data.status === "published" ? data.status : undefined;
  const day = (raw: unknown) =>
    raw instanceof Date ? raw.toISOString().slice(0, 10) : typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : undefined;
  const createdApprox = typeof data.createdApprox === "boolean" ? data.createdApprox : undefined;
  const source = data.source as { note?: unknown } | undefined;
  const note = createdApprox && typeof source?.note === "string" ? source.note : undefined;
  return { status, publishedAt: day(data.publishedAt), createdAt: day(data.createdAt), createdApprox, note };
}

/** `keep`: an existing item's status and dates (G12 published the content; a re-import must not undo it), and with an
 * estimated date its source note, so the import never puts back a note about a date the file no longer carries. */
export function renderItem(fm: Frontmatter, body: string, imageLine?: string, keep?: Kept): string {
  const source = keep?.note ? { ...fm.source, note: keep.note } : fm.source;
  const ordered: [string, unknown][] = [
    ["mode", fm.mode],
    ["type", fm.type],
    ["title", fm.title],
    ["summary", ""],
    ["category", fm.category],
    ...(fm.series ? ([["series", { slug: fm.series.slug, order: fm.series.order }]] as [string, unknown][]) : []),
    ["tags", fm.tags],
    ["lang", "he"],
    ["status", keep?.status ?? "draft"],
    ["publishedAt", keep?.publishedAt ?? fm.publishedAt],
    ...(keep?.createdAt ? ([["createdAt", keep.createdAt]] as [string, unknown][]) : []),
    ...(keep?.createdApprox === undefined ? [] : ([["createdApprox", keep.createdApprox]] as [string, unknown][])),
    ["source", source.note ? source : { kind: source.kind, ref: source.ref }],
    ...(fm.abstract ? ([["abstract", fm.abstract]] as [string, unknown][]) : []),
    ["sample", false],
  ];
  const yaml = [...ordered.map(([k, v]) => `${k}: ${JSON.stringify(v)}`), ...(imageLine ? [imageLine] : [])].join("\n");
  return `---\n${yaml}\n---\n\n${body.replace(/\s+$/, "")}\n`;
}

// ---------------------------------------------------------------- manifest + build

interface ManifestSeries {
  slug: string;
  snapshot: string;
  ref: string;
  mode: Mode;
  category: string;
  note?: string;
  flags?: string[];
  posts?: Record<string, { flags?: string[] }>;
}
interface ManifestItem {
  slug: string;
  mode: Mode;
  type: ItemType;
  category: string;
  title?: string;
  snapshot: string;
  /** religousphilosophy snapshots carry a sibling .meta.json (title, published, author). */
  meta?: string;
  dropLeadingLines?: number;
  source: { kind: "drive" | "religousphilosophy"; ref: string; note?: string };
  url?: string;
  publishedAt?: string;
  flags?: string[];
  names?: string[];
}
interface Excluded {
  ref: string;
  title: string;
  reason: string;
}
export interface Manifest {
  series: ManifestSeries[];
  items: ManifestItem[];
  excluded?: Excluded[];
  notes?: string[];
}

interface CvSource {
  sources: Record<string, string>;
  facts: { id: string; cv: string; section: string; original: string; text: string; title?: boolean; flags?: string[] }[];
  contradictions: { facts: string[]; note: string }[];
}

interface ReportRow {
  file: string;
  title: string;
  kind: string;
  ref: string;
  flags: string[];
}

function writeIfChanged(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === content) return;
  fs.writeFileSync(file, content);
}

function prepareBody(raw: string, dropLeadingLines = 0): { body: string; flags: string[]; names: string[] } {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  let rest = cleanExport(lines.slice(dropLeadingLines).join("\n"));
  rest = cleanLinks(rest);
  const s = stripPrivate(rest);
  return {
    body: s.text.replace(/\s+$/, ""),
    flags: [...s.removed.map((r) => `stripped:${r}`), ...contentWarnings(s.text)],
    names: detectPersonNames(s.text),
  };
}

export interface BuildOptions {
  scriptsDir: string;
  contentDir: string;
}

export function build({ scriptsDir, contentDir }: BuildOptions): { items: number; facts: number } {
  const manifest = JSON.parse(fs.readFileSync(path.join(scriptsDir, "manifest.json"), "utf8")) as Manifest;
  const rows: ReportRow[] = [];
  const seen = new Set<string>();
  const emit = (mode: Mode, slug: string, fm: Frontmatter, body: string, flags: string[]) => {
    if (seen.has(slug)) throw new Error(`duplicate slug ${slug}`);
    seen.add(slug);
    const rel = `items/${mode}/${slug}.md`;
    // A re-run keeps the item's cover (the `image` line), which the importer does not own.
    const file = path.join(contentDir, rel);
    const imageLine = fs.existsSync(file) ? /^image: \{.*\}$/m.exec(fs.readFileSync(file, "utf8").split("\n---")[0])?.[0] : undefined;
    const head = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n---")[0] : "";
    // a new file gets its creation day once; a re-import keeps what the file has
    const keep = head ? keptFields(head) : { createdAt: createdOnCreate(fm.publishedAt) };
    writeIfChanged(file, renderItem(fm, body, imageLine, keep));
    rows.push({ file: rel, title: fm.title, kind: fm.source.kind, ref: fm.source.ref, flags: [...new Set(flags)].sort() });
  };

  for (const s of manifest.series) {
    const doc = fs.readFileSync(path.join(scriptsDir, s.snapshot), "utf8");
    const posts = parseSeries(doc);
    for (const p of posts) {
      const prep = prepareBody(p.body);
      const flags = [
        ...prep.flags,
        ...prep.names.map((n) => `person-name:${n}`),
        ...(p.date ? [] : ["date-placeholder"]),
        ...(s.flags ?? []),
        ...(s.posts?.[String(p.order)]?.flags ?? []),
      ];
      const slug = `${s.slug}-${String(p.order).padStart(2, "0")}`;
      emit(
        s.mode,
        slug,
        {
          mode: s.mode,
          type: "post",
          title: p.title,
          category: s.category,
          tags: [],
          publishedAt: p.date ?? PLACEHOLDER_DATE,
          series: { slug: s.slug, order: p.order },
          source: { kind: "drive", ref: s.ref, note: [s.note, `section: ${p.heading}`].filter(Boolean).join("; ") },
        },
        prep.body,
        flags,
      );
    }
  }

  for (const it of manifest.items) {
    const raw = fs.readFileSync(path.join(scriptsDir, it.snapshot), "utf8");
    const meta = it.meta
      ? (JSON.parse(fs.readFileSync(path.join(scriptsDir, it.meta), "utf8")) as { title: string; published: string | null })
      : undefined;
    const prep = prepareBody(raw, it.dropLeadingLines);
    const publishedAt = it.publishedAt ?? meta?.published ?? PLACEHOLDER_DATE;
    const title = it.title ?? meta?.title;
    if (!title) throw new Error(`${it.slug}: no title`);
    const flags = [
      ...prep.flags,
      ...[...prep.names, ...(it.names ?? [])].map((n) => `person-name:${n}`),
      ...(publishedAt === PLACEHOLDER_DATE ? ["date-placeholder"] : []),
      ...(it.flags ?? []),
    ];
    emit(
      it.mode,
      it.slug,
      { mode: it.mode, type: it.type, title, category: it.category, tags: [], publishedAt, source: it.source },
      prep.body,
      flags,
    );
  }

  // CV facts
  const cvSrc = JSON.parse(fs.readFileSync(path.join(scriptsDir, "sources", "cv-facts.source.json"), "utf8")) as CvSource;
  // A re-run keeps each fact's existing status (round 6 published the unflagged ones).
  const cvFile = path.join(contentDir, "cv-facts.json");
  const keptStatus = new Map<string, string>(
    fs.existsSync(cvFile) ? (JSON.parse(fs.readFileSync(cvFile, "utf8")).facts ?? []).map((f: { id: string; status: string }) => [f.id, f.status]) : [],
  );
  const facts = [...cvSrc.facts]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((f) => {
      const fileId = cvSrc.sources[f.cv];
      if (!fileId) throw new Error(`cv fact ${f.id}: unknown cv ${f.cv}`);
      const flags = [...new Set([...cvFlags(f), ...(f.flags ?? [])])].sort();
      return { id: f.id, text: f.text, status: keptStatus.get(f.id) ?? "draft", cv: f.cv, source: { fileId, section: f.section }, original: f.original, flags };
    });
  const cvOut = {
    note: "Every fact is a draft for Yotam's approval. `text` is a Hebrew rendering of `original` (English CV text); flags say what to check. Unapproved facts feed the pipeline's fact check only and never the public CV page.",
    facts,
    contradictions: cvSrc.contradictions,
  };
  writeIfChanged(path.join(contentDir, "cv-facts.json"), `${JSON.stringify(cvOut, null, 2)}\n`);

  // The report keeps the sections written by hand after the import: "Round 6 publishing" (G12) and "Round 2: ...".
  const reportFile = path.join(contentDir, "import-report.md");
  const prev = fs.existsSync(reportFile) ? fs.readFileSync(reportFile, "utf8") : "";
  const section = (title: string): string => {
    const m = new RegExp(`^## ${title}[^\\n]*\\n[\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m").exec(prev);
    return m ? m[0] : "";
  };
  let out = report(rows.sort((a, b) => a.file.localeCompare(b.file)), facts, cvSrc, manifest);
  const r6 = section("Round 6 publishing");
  if (r6 && !out.includes("## Round 6 publishing")) {
    const at = out.search(/^## /m);
    out = at < 0 ? `${out}\n${r6}` : `${out.slice(0, at)}${r6}\n${out.slice(at)}`;
  }
  const r2 = section("Round 2: developer content");
  if (r2 && !out.includes("## Round 2: developer content")) out = `${out.replace(/\s+$/, "")}\n\n${r2.replace(/\s+$/, "")}\n`;
  writeIfChanged(reportFile, out);
  return { items: rows.length, facts: facts.length };
}

const cell = (s: string): string => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

function report(rows: ReportRow[], facts: { id: string; cv: string; flags: string[] }[], cv: CvSource, m: Manifest): string {
  const out: string[] = [];
  out.push("# Import report (Phase 2, step A)", "");
  out.push(
    "Generated by `node scripts/import/import.ts build` from `scripts/import/manifest.json` and the snapshots in `scripts/import/sources/`. Re-running it gives the same files. Everything below is `status: draft`; nothing is published.",
    "",
  );
  out.push("## Flags used", "");
  out.push(
    "- `date-placeholder`: the source gives no date; `publishedAt` is " + PLACEHOLDER_DATE + " and must be set before publishing.",
    "- `date-from-drive-modified`: `publishedAt` is the Drive file's last-modified date, not a publication date.",
    "- `transcribed`: the snapshot is the importing agent's copy of the connector's text, not an exact Drive export; check it against the original before publishing.",
    "- `person-name:<name>`: a titled personal name in the text (scholars, lecturers); confirm it may appear.",
    "- `stripped:<kind>`: the importer removed grades / lecturer comments / ID numbers.",
    "- `safety-pattern:*`: text the publish-time safety gate will reject (for example `localhost`).",
    "- `encoding-damage`: broken characters in the source (for example an emoji that became `ð·`).",
    "- `personal-detail`: family or personal information Yotam may not want on the site.",
    "- `authorship-check`: the piece presents another person's view at length; confirm it is Yotam's own text.",
    "- `degree-work`: written for a Bar-Ilan course; confirm it may be published.",
    "- `title-needs-check` (items): the title was composed from the document's own heading lines.",
    "- `sefaria-mention`: the post discusses Yotam's work or team at Sefaria; Sefaria is his role, never a client, so check the framing.",
    "",
    "CV facts (`content/cv-facts.json`) carry their own flags:",
    "",
    "- `number-needs-check`: the fact contains a figure (years, counts, percentages); the AI-enablement CV is known to inflate figures.",
    "- `title-needs-check`: the fact states a role or job title (found by role words in the Hebrew or English text, or marked by hand).",
    "- `source-disputed`: the fact comes from the AI-enablement CV, which Yotam's notes say holds a disputed title and inflated figures.",
    "- `impact-claim-needs-check`: an outcome claim (\"slashed wait times\", \"serving millions\") that the CV states without evidence.",
    "- `person-name:<name>`: a named private person (for example a supervisor).",
    "",
  );
  out.push(`## Items (${rows.length})`, "");
  out.push("| File | Title | Source | Ref | Flags |", "|---|---|---|---|---|");
  for (const r of rows) out.push(`| \`${r.file}\` | ${cell(r.title)} | ${r.kind} | \`${r.ref}\` | ${r.flags.map((f) => `\`${cell(f)}\``).join(" ") || "–"} |`);
  out.push("");
  out.push(`## CV facts (${facts.length}) → \`content/cv-facts.json\``, "");
  for (const [k, id] of Object.entries(cv.sources).sort()) out.push(`- \`${k}\`: Drive \`${id}\` (${facts.filter((f) => f.cv === k).length} facts)`);
  const count = (flag: string) => facts.filter((f) => f.flags.includes(flag)).length;
  out.push(
    `- flagged \`number-needs-check\`: ${count("number-needs-check")}; \`title-needs-check\`: ${count("title-needs-check")}; \`source-disputed\`: ${count("source-disputed")}; \`person-name\`: ${facts.filter((f) => f.flags.some((x) => x.startsWith("person-name"))).length}`,
    "- Phone number and e-mail are not imported (contact details are not facts, and the page must not show the phone).",
    "",
  );
  if (cv.contradictions.length) {
    out.push("### Contradictions between the CVs (not resolved)", "");
    for (const c of cv.contradictions) out.push(`- ${c.facts.map((f) => `\`${f}\``).join(" vs ")}: ${c.note}`);
    out.push("");
  }
  if (m.excluded?.length) {
    out.push(`## Found but not imported (${m.excluded.length})`, "");
    out.push("| Ref | Title | Reason |", "|---|---|---|");
    for (const e of [...m.excluded].sort((a, b) => a.reason.localeCompare(b.reason) || a.ref.localeCompare(b.ref)))
      out.push(`| \`${cell(e.ref)}\` | ${cell(e.title)} | ${cell(e.reason)} |`);
    out.push("");
  }
  if (m.notes?.length) {
    out.push("## Notes", "");
    for (const n of m.notes) out.push(`- ${n}`);
    out.push("");
  }
  return out.join("\n");
}

// ---------------------------------------------------------------- fetch (network, optional)

async function fetchReligousphilosophy(scriptsDir: string): Promise<void> {
  const manifest = JSON.parse(fs.readFileSync(path.join(scriptsDir, "manifest.json"), "utf8")) as Manifest;
  for (const it of manifest.items.filter((i) => i.source.kind === "religousphilosophy")) {
    if (!it.url || !it.meta) throw new Error(`${it.slug}: religousphilosophy items need url and meta`);
    const res = await fetch(it.url);
    if (!res.ok) throw new Error(`${it.url}: HTTP ${res.status}`);
    const a = extractRscArticle(await res.text());
    if (a.author !== "יותם פרום") throw new Error(`${it.url}: author is ${a.author}, not Yotam; refusing to import`);
    writeIfChanged(path.join(scriptsDir, it.snapshot), `${a.body}\n`);
    writeIfChanged(
      path.join(scriptsDir, it.meta),
      `${JSON.stringify({ url: it.url, title: a.title, author: a.author, published: a.published }, null, 2)}\n`,
    );
    console.log(`fetched ${it.slug} (${a.body.length} chars)`);
  }
}

// ---------------------------------------------------------------- CLI

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2] ?? "build";
  const contentDir = path.resolve(here, "..", "..", "content");
  if (cmd === "build") {
    const r = build({ scriptsDir: here, contentDir });
    console.log(`import: ${r.items} draft items, ${r.facts} cv facts -> ${contentDir}`);
  } else if (cmd === "fetch") {
    fetchReligousphilosophy(here).catch((e: unknown) => {
      console.error(e);
      process.exit(1);
    });
  } else {
    console.error("usage: node scripts/import/import.ts [build|fetch]");
    process.exit(2);
  }
}
