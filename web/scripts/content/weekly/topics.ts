// Picks the week's topic per mode from the E1 backlog (topics.yaml, parsed by the caller). Read only: the job never
// edits the backlog; a topic already run (live or approved in the run table) is skipped instead.
// Tolerant of the backlog's exact field names until E1 settles them: topic|title, mode, angle, priority, status, slug,
// id, sources. Only accepted topics run ("accepted" / "מאושר"); proposals ("proposed" / "מוצע") never do.
import type { PipelineMode } from "../../../src/lib/pipeline-runs/stages";

export interface Topic {
  key: string;
  title: string;
  mode: PipelineMode;
  angle: string;
  /** Lower runs first (1 = top). "high" | "medium" | "low" map to 1 | 2 | 3. */
  priority: number;
  slug: string;
  sources: string[];
  order: number;
}

const ACCEPTED = new Set(["accepted", "מאושר", "approved"]);
const MODES = new Set(["developer", "together", "philosopher"]);
const NAMED: Record<string, number> = { high: 1, medium: 2, low: 3, גבוהה: 1, בינונית: 2, נמוכה: 3 };

/** A Latin slug for the run folder and the item file. */
export function slugFor(raw: unknown, mode: string, week: string, n: number): string {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 80) return s;
  return `weekly-${mode}-${week.toLowerCase()}-${n}`;
}

const keyOf = (t: Record<string, unknown>, title: string, mode: string) =>
  typeof t.id === "string" || typeof t.id === "number" ? `id:${t.id}` : `${mode}:${title.trim().replace(/\s+/g, " ")}`;

export function normalizeTopics(data: unknown, week: string): Topic[] {
  const list = Array.isArray(data) ? data : Array.isArray((data as { topics?: unknown })?.topics) ? (data as { topics: unknown[] }).topics : [];
  const out: Topic[] = [];
  list.forEach((raw, i) => {
    if (!raw || typeof raw !== "object") return;
    const t = raw as Record<string, unknown>;
    const title = String(t.topic ?? t.title ?? "").trim();
    const mode = String(t.mode ?? "");
    if (!title || !MODES.has(mode) || !ACCEPTED.has(String(t.status ?? "").trim())) return;
    const p = t.priority;
    const priority = typeof p === "number" ? p : (NAMED[String(p ?? "").trim()] ?? 99);
    const sources = Array.isArray(t.sources)
      ? t.sources.map((s) => (typeof s === "string" ? s : String((s as { url?: unknown; ref?: unknown })?.url ?? (s as { ref?: unknown })?.ref ?? ""))).filter(Boolean)
      : [];
    out.push({
      key: keyOf(t, title, mode),
      title,
      mode: mode as PipelineMode,
      angle: String(t.angle ?? "").trim(),
      priority,
      slug: slugFor(t.slug ?? t.id, mode, week, i + 1), // the same slug research (E2) resolves: slug, else id
      sources,
      order: i,
    });
  });
  return out;
}

/** The top accepted topic of this mode not yet used: lowest priority number, then file order. */
export function pickTopic(topics: Topic[], mode: PipelineMode, used: readonly string[]): Topic | null {
  const skip = new Set(used);
  return topics.filter((t) => t.mode === mode && !skip.has(t.key)).sort((a, b) => a.priority - b.priority || a.order - b.order)[0] ?? null;
}
