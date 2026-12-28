// Resolve the topic of a research run from its slug. Pure: the CLI reads and parses the files and passes them in.
// Order: content/topics.yaml (E1's backlog, an entry with this slug), then content-runs/<slug>/meta.json plus
// idea.md. A topic still proposed ("מוצע") or rejected is refused: research runs for accepted topics only.
import type { ResearchMode, ResearchTopic } from "./types";

const MODES: ResearchMode[] = ["philosopher", "developer", "together"];
/** Statuses that are not (yet) accepted. Anything else in the backlog counts as accepted. */
export const NOT_ACCEPTED = ["proposed", "suggested", "מוצע", "rejected", "נדחה", "archived", "בארכיון", "dropped"];

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Raw = Record<string, unknown>;

const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter((x): x is string => !!x) : str(v) ? [str(v)!] : [];

/** Entries of a parsed topics.yaml: a list, or { topics: [...] }, or { <mode>: [...] }. */
export function topicEntries(doc: unknown): Raw[] {
  if (Array.isArray(doc)) return doc.filter((x): x is Raw => !!x && typeof x === "object");
  if (!doc || typeof doc !== "object") return [];
  const d = doc as Raw;
  if (Array.isArray(d.topics)) return topicEntries(d.topics);
  const out: Raw[] = [];
  for (const m of MODES) {
    if (Array.isArray(d[m])) for (const e of topicEntries(d[m])) out.push({ mode: m, ...e });
  }
  return out;
}

export class TopicError extends Error {}

function fromRaw(slug: string, e: Raw, fallbackMode?: unknown): ResearchTopic {
  const title = str(e.topic) ?? str(e.title) ?? str(e.name);
  if (!title) throw new TopicError(`topic "${slug}" has no title`);
  const mode = (str(e.mode) ?? str(fallbackMode)) as ResearchMode | undefined;
  if (!mode || !MODES.includes(mode)) throw new TopicError(`topic "${slug}" has no valid mode (${MODES.join(", ")})`);
  const angle = str(e.angle);
  const queries = strList(e.queries ?? e.keywords);
  const queriesEn = strList(e.queriesEn ?? e.queries_en ?? e.keywordsEn);
  const he = queries.length ? queries : [title, ...(angle ? [angle] : [])];
  return { slug, title, mode, ...(angle ? { angle } : {}), queries: he, queriesEn: queriesEn.length ? queriesEn : he };
}

/**
 * The topic for a slug. `topicsDoc` is the parsed topics.yaml (or undefined), `meta` the run's parsed meta.json
 * (or undefined) and `idea` the run's idea.md text (or undefined).
 */
export function resolveTopic(slug: string, input: { topicsDoc?: unknown; meta?: unknown; idea?: string }): ResearchTopic {
  if (!SLUG_RE.test(slug)) throw new TopicError(`bad slug "${slug}"`);
  // A backlog entry without a slug is found by its id (the E1 ids are Latin slugs too).
  const entry = topicEntries(input.topicsDoc).find((e) => (str(e.slug) ?? str(e.id)) === slug);
  if (entry) {
    const status = (str(entry.status) ?? "").toLowerCase();
    if (status && NOT_ACCEPTED.includes(status)) {
      throw new TopicError(`topic "${slug}" is "${status}": research runs only for topics Yotam accepted`);
    }
    return fromRaw(slug, entry);
  }
  const meta = (input.meta && typeof input.meta === "object" ? input.meta : undefined) as Raw | undefined;
  if (meta) {
    const ideaTitle = input.idea?.split("\n").map((l) => l.replace(/^#+\s*/, "").trim()).find(Boolean);
    return fromRaw(slug, { ...meta, title: str(meta.title) ?? ideaTitle }, meta.mode);
  }
  throw new TopicError(`no topic "${slug}" in content/topics.yaml and no content-runs/${slug}/meta.json`);
}
