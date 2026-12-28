// The "Analytics → Agents & exports" numbers (r6 G28): the daily aggregate rows folded into the admin tables.
import { viewsEnabled } from "../views/config";
import { getExportStore, type ExportRow } from "../views/exports";
import { dayKey } from "../views/visitor";

export type AgentsRange = "week" | "month";
export interface Tally {
  key: string;
  hits: number;
  visitors: number;
}

export interface AgentsReport {
  state: "ok" | "not-configured" | "unavailable";
  since: string;
  total: Tally;
  byKind: Tally[];
  byFamily: Tally[];
  byAgent: Tally[];
  byPage: Tally[];
  byDay: Tally[];
  /** Per day and user-agent family: the families over time. */
  byDayFamily: (Tally & { family: string })[];
  /** Per page and kind: which format each page was exported or fetched in. */
  byPageKind: (Tally & { kind: string })[];
}

export function tally(rows: ExportRow[], keyOf: (r: ExportRow) => string): Tally[] {
  const m = new Map<string, Tally>();
  for (const r of rows) {
    const k = keyOf(r);
    const t = m.get(k) ?? { key: k, hits: 0, visitors: 0 };
    t.hits += r.hits;
    t.visitors += r.visitors;
    m.set(k, t);
  }
  return [...m.values()].sort((a, b) => b.hits - a.hits || a.key.localeCompare(b.key));
}

export function sinceDay(range: AgentsRange, now = new Date()): string {
  const days = range === "month" ? 29 : 6;
  return dayKey(new Date(now.getTime() - days * 86_400_000));
}

export function foldRows(rows: ExportRow[], since: string, state: AgentsReport["state"] = "ok"): AgentsReport {
  const [total] = tally(rows, () => "all");
  return {
    state,
    since,
    total: total ?? { key: "all", hits: 0, visitors: 0 },
    byKind: tally(rows, (r) => r.kind),
    byFamily: tally(rows, (r) => r.family),
    byAgent: tally(rows, (r) => r.agent),
    byPage: tally(rows, (r) => r.path).slice(0, 100),
    byDay: tally(rows, (r) => r.day).sort((a, b) => b.key.localeCompare(a.key)),
    byDayFamily: tally(rows, (r) => `${r.day}\u0000${r.family}`)
      .map((t) => ({ ...t, key: t.key.split("\u0000")[0], family: t.key.split("\u0000")[1] }))
      .sort((a, b) => b.key.localeCompare(a.key) || a.family.localeCompare(b.family)),
    byPageKind: tally(rows, (r) => `${r.path}\u0000${r.kind}`)
      .slice(0, 200)
      .map((t) => ({ ...t, key: t.key.split("\u0000")[0], kind: t.key.split("\u0000")[1] })),
  };
}

export async function loadAgentsReport(range: AgentsRange): Promise<AgentsReport> {
  const since = sinceDay(range);
  if (!viewsEnabled()) return foldRows([], since, "not-configured");
  try {
    const store = await getExportStore();
    if (!store) return foldRows([], since, "not-configured");
    return foldRows(await store.rows(since), since);
  } catch (err) {
    console.error(`agents report: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return foldRows([], since, "unavailable");
  }
}
