// G24: the weekly pipeline's run record in Yotam's PERSONAL Trove. After each run, one dated entry goes into the
// "AI content runs" chapter of the yotam-site project book, through the trove CLI with --no-session. /content ideate
// and /content sources read these entries back (the feedback loop).
//
// Safety, in code:
//   - one book only (TROVE_PROJECT_BOOK); any other id is refused before a command runs;
//   - the signed-in account must be the personal one (`auth whoami` emailKind "personal"), never the Sefaria profile;
//   - the book's own title must be the yotam-site project book (a second check against a wrong id);
//   - one entry per run and outcome (a marker comment), so a re-run never writes twice;
//   - refs only: topic, source refs, thesis, outcome, link. No passages, quotes or run files go to Trove.
// No runtime imports (node: builtins only), so Node's type stripping loads it from the weekly job as is.

export const TROVE_PROJECT_BOOK = "cmvmoa9kw01ru0jkg57klwj5l";
/** The book's pages are "Projects · yotam-site · <chapter>"; a page is one top-level `# ` section. */
export const TROVE_BOOK_PREFIX = "Projects · yotam-site";
export const TROVE_CHAPTER = `${TROVE_BOOK_PREFIX} · AI content runs`;
export const TROVE_CHAPTER_INTRO =
  "> Load this page when: you plan, research or review a weekly AI content run, or want to know what earlier runs " +
  "proposed and how they ended. One dated entry per run, written by the weekly job (`web/scripts/content/weekly/trove-record.mjs`).";
const MAX_SOURCES = 20;

export interface TroveRunRecord {
  runId: number;
  /** YYYY-MM-DD. */
  date: string;
  mode: string;
  stage: number;
  /** The run's status at the end of the job (awaiting-approval, draft-ready, failed, ...). */
  outcome: string;
  topic: string;
  slug: string;
  /** Source refs (Sefaria refs, Trove "<book>:p<page>", URLs, repo paths). Refs only. */
  sources: string[];
  /** His approved thesis (verbatim), or the model's proposal marked as such, or none yet. */
  thesis: { text: string; by: "yotam" | "proposal" } | null;
  link: string | null;
  tokens?: number;
  note?: string;
}

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}
/** Runs the trove CLI with an argument list (never a shell string). */
export type TroveExec = (args: string[]) => Promise<ExecResult>;

export interface TroveDeps {
  exec: TroveExec;
  /** Writes text to a fresh temporary file and returns its path (the CLI reads content with --file). */
  tempFile: (text: string) => Promise<string>;
  env?: Record<string, string | undefined>;
}

export type TroveOutcome =
  | { status: "written"; page: "new-chapter" | "existing-chapter" }
  | { status: "exists" }
  | { status: "skipped"; reason: "off" | "not-personal" | "wrong-book" | "signed-out" }
  | { status: "failed"; reason: string };

/** One line, trimmed and capped; a leading `#` is escaped so no value can start a new Trove page or heading. */
export function oneLine(v: unknown, max = 500): string {
  const s = String(v ?? "")
    .replace(/<!--|-->/g, "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const capped = s.length > max ? `${s.slice(0, max - 1)}…` : s;
  return capped.replace(/^#/, "\\#");
}

export const entryMarker = (r: Pick<TroveRunRecord, "runId" | "outcome">): string =>
  `<!-- ai-run:${Math.trunc(r.runId)}:${oneLine(r.outcome, 40).replace(/[^a-z-]/g, "")} -->`;

/** The entry: a `##` section under the chapter, English labels like the rest of the book. */
export function formatEntry(r: TroveRunRecord): string {
  const refs = [...new Set(r.sources.map((s) => oneLine(s, 300)).filter(Boolean))];
  const shown = refs.slice(0, MAX_SOURCES);
  const lines = [
    `## ${oneLine(r.date, 10)} · ${oneLine(r.topic, 200)} (run ${Math.trunc(r.runId)})`,
    entryMarker(r),
    "",
    `- Mode: ${oneLine(r.mode, 20)} · stage ${Math.trunc(r.stage)} · outcome: **${oneLine(r.outcome, 40)}**`,
    `- Run folder: \`content-runs/${oneLine(r.slug, 80)}/\``,
    r.thesis
      ? r.thesis.by === "yotam"
        ? `- Thesis (Yotam's, verbatim): ${oneLine(r.thesis.text, 1_000)}`
        : `- Thesis proposal (the model's, not Yotam's): ${oneLine(r.thesis.text, 1_000)}`
      : "- Thesis: none yet",
    `- Sources (${refs.length}):${shown.length ? "" : " none recorded"}`,
    ...shown.map((s) => `  - ${s}`),
    ...(refs.length > shown.length ? [`  - … and ${refs.length - shown.length} more`] : []),
    `- Link: ${r.link ? oneLine(r.link, 500) : "none"}`,
    ...(typeof r.tokens === "number" ? [`- Tokens: ${Math.max(0, Math.trunc(r.tokens))}`] : []),
    ...(r.note ? [`- Note: ${oneLine(r.note, 500)}`] : []),
  ];
  return `${lines.join("\n")}\n`;
}

const T = ["--no-session"];

function parseJson(out: ExecResult): unknown {
  if (out.code !== 0) return null;
  try {
    return JSON.parse(out.stdout);
  } catch {
    return null;
  }
}

interface TocItem {
  id?: string;
  title?: string;
  pageCount?: number;
  toc?: Array<{ title?: string; page?: number; level?: number }>;
}

/** Writes one run record. Never throws: the weekly job logs the outcome and goes on (Trove is a record, not a gate). */
export async function recordRun(record: TroveRunRecord, deps: TroveDeps, book: string = TROVE_PROJECT_BOOK): Promise<TroveOutcome> {
  try {
    const env = deps.env ?? {};
    if (env.TROVE_RECORD === "off") return { status: "skipped", reason: "off" };
    if (book !== TROVE_PROJECT_BOOK) return { status: "skipped", reason: "wrong-book" };

    const who = parseJson(await deps.exec([...T, "--json", "auth", "whoami"])) as { emailKind?: string } | null;
    if (!who) return { status: "skipped", reason: "signed-out" };
    if (who.emailKind !== "personal") return { status: "skipped", reason: "not-personal" };

    const tocOut = parseJson(await deps.exec([...T, "--json", "items", "toc", book])) as { items?: TocItem[] } | null;
    const item = tocOut?.items?.find((i) => i?.id === book);
    if (!item) return { status: "failed", reason: "book not readable" };
    const first = item.toc?.[0]?.title ?? item.title ?? "";
    if (!String(item.title ?? "").startsWith(TROVE_BOOK_PREFIX) && !String(first).startsWith(TROVE_BOOK_PREFIX)) {
      return { status: "skipped", reason: "wrong-book" };
    }

    const entry = formatEntry(record);
    const marker = entryMarker(record);
    const chapter = item.toc?.find((t) => (t.level ?? 1) === 1 && String(t.title ?? "").trim() === TROVE_CHAPTER);

    if (!chapter?.page) {
      const file = await deps.tempFile(`\n\n# ${TROVE_CHAPTER}\n\n${TROVE_CHAPTER_INTRO}\n\n${entry}`);
      const r = await deps.exec([...T, "items", "append", book, "--file", file]);
      return r.code === 0 ? { status: "written", page: "new-chapter" } : { status: "failed", reason: `append: ${oneLine(r.stderr, 300)}` };
    }

    const page = await deps.exec([...T, "items", "get", `${book}:${chapter.page}`]);
    if (page.code !== 0) return { status: "failed", reason: `get: ${oneLine(page.stderr, 300)}` };
    if (page.stdout.includes(marker)) return { status: "exists" };
    if (!page.stdout.trimStart().startsWith(`# ${TROVE_CHAPTER}`)) return { status: "failed", reason: "chapter page moved" };
    const file = await deps.tempFile(`${page.stdout.replace(/\s+$/, "")}\n\n${entry}`);
    const r = await deps.exec([...T, "items", "put", `${book}:${chapter.page}`, "--file", file]);
    return r.code === 0 ? { status: "written", page: "existing-chapter" } : { status: "failed", reason: `put: ${oneLine(r.stderr, 300)}` };
  } catch (e) {
    return { status: "failed", reason: oneLine((e as Error)?.message ?? e, 300) };
  }
}

// ---- the run folder → a record (the CLI reads content-runs/<slug>/; read is injected) ------------------------------

export type ReadFile = (file: string) => string | null;

/** His thesis from thesis.md (between the markers pipeline.mjs uses), else the model's proposal, else null. */
export function thesisFromRun(read: ReadFile, dir: string): TroveRunRecord["thesis"] {
  const his = /<!-- thesis:start -->\n?([\s\S]*?)\n?<!-- thesis:end -->/.exec(read(`${dir}/thesis.md`) ?? "")?.[1]?.trim();
  if (his) return { text: his, by: "yotam" };
  const proposed = (read(`${dir}/thesis.proposed.md`) ?? "")
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("#"))
    .join(" ")
    .trim();
  return proposed ? { text: proposed, by: "proposal" } : null;
}

/** Source refs from sources.json (E2), falling back to the topic's own sources in idea.md. */
export function sourcesFromRun(read: ReadFile, dir: string): string[] {
  const raw = read(`${dir}/sources.json`);
  if (raw) {
    try {
      const j = JSON.parse(raw) as { sources?: Array<{ ref?: unknown; url?: unknown }> };
      const refs = (j.sources ?? []).map((s) => String(s?.url || s?.ref || "")).filter(Boolean);
      if (refs.length) return refs;
    } catch {
      // a broken file: fall through to idea.md
    }
  }
  const idea = read(`${dir}/idea.md`) ?? "";
  const at = idea.indexOf("## Sources already found");
  if (at < 0) return [];
  return idea
    .slice(at)
    .split("\n")
    .slice(1)
    .filter((l) => l.startsWith("- "))
    .map((l) => l.slice(2).trim());
}

export function titleFromRun(read: ReadFile, dir: string): string | null {
  try {
    const t = (JSON.parse(read(`${dir}/meta.json`) ?? "{}") as { title?: unknown }).title;
    return typeof t === "string" && t.trim() ? t.trim() : null;
  } catch {
    return null;
  }
}
