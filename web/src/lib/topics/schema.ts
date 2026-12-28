// E1: the topic backlog (content/topics.yaml). One list for the three modes; priority orders topics within a mode
// (1 = next). Proposals (from /content ideate or the admin) stay "proposed" (מוצע) until Yotam accepts them.
// Pure: the store (store.ts) reads and writes the file, the routes call these operations.
import { z } from "zod";
import { MODES, type Mode } from "@/lib/schema";

export const TOPIC_STATUSES = ["proposed", "accepted", "in-progress", "drafted", "rejected"] as const;
export type TopicStatus = (typeof TOPIC_STATUSES)[number];

const ID = /^[a-z0-9][a-z0-9-]{0,80}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** The Latin slug research (E2) and the weekly job (E3) find a topic by: run folder and item file name. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const Query = z.string().trim().min(1).max(200);

/** A source found so far: an item path, a labels.json key, a Sefaria ref, a Trove page or a URL, as plain text. */
export const TopicSource = z.string().trim().min(1).max(500);

export const Topic = z
  .object({
    id: z.string().regex(ID),
    topic: z.string().trim().min(1).max(200),
    mode: z.enum(MODES),
    angle: z.string().trim().max(1000),
    priority: z.number().int().min(1).max(10_000),
    status: z.enum(TOPIC_STATUSES),
    sources: z.array(TopicSource).max(50),
    createdAt: z.string().regex(DAY),
    // Optional (E2/E3): without a slug, research and the weekly job use the id. queries (Hebrew) and queriesEn (web
    // and repos) sharpen the source search.
    slug: z.string().regex(SLUG).max(80).optional(),
    queries: z.array(Query).max(10).optional(),
    queriesEn: z.array(Query).max(10).optional(),
  })
  .strict();
export type Topic = z.infer<typeof Topic>;

export const TopicsFile = z
  .object({
    version: z.literal(1),
    note: z.string().optional(),
    topics: z.array(Topic),
  })
  .strict()
  .superRefine((f, ctx) => {
    const seen = new Set<string>();
    f.topics.forEach((t, i) => {
      if (seen.has(t.id)) ctx.addIssue({ code: "custom", message: `duplicate id ${t.id}`, path: ["topics", i, "id"] });
      seen.add(t.id);
    });
  });
export type TopicsFile = z.infer<typeof TopicsFile>;

/** Which status moves are allowed. Rejected topics can be reopened as proposals; nothing is deleted. */
export const TRANSITIONS: Record<TopicStatus, readonly TopicStatus[]> = {
  proposed: ["accepted", "rejected"],
  accepted: ["in-progress", "rejected"],
  "in-progress": ["drafted", "accepted"],
  drafted: ["in-progress"],
  rejected: ["proposed"],
};

export const canTransition = (from: TopicStatus, to: TopicStatus): boolean => TRANSITIONS[from].includes(to);

// ---- inputs (strict allowlists for the API) ----

export const NewTopicInput = z
  .object({
    topic: Topic.shape.topic,
    mode: Topic.shape.mode,
    angle: Topic.shape.angle.default(""),
    sources: Topic.shape.sources.default([]),
  })
  .strict();
export type NewTopicInput = z.infer<typeof NewTopicInput>;

export const PatchInput = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("edit"),
      topic: Topic.shape.topic.optional(),
      mode: Topic.shape.mode.optional(),
      angle: Topic.shape.angle.optional(),
      sources: Topic.shape.sources.optional(),
    })
    .strict(),
  z.object({ action: z.literal("status"), status: z.enum(TOPIC_STATUSES) }).strict(),
  z.object({ action: z.literal("move"), direction: z.enum(["up", "down"]) }).strict(),
]);
export type PatchInput = z.infer<typeof PatchInput>;

// ---- operations (pure; each returns a new list) ----

export type OpResult = { ok: true; topics: Topic[]; topic: Topic } | { ok: false; error: "not_found" | "illegal_transition" };

/** A mode's topics in priority order (ties: older first, then id). */
export function byPriority(topics: readonly Topic[], mode: Mode): Topic[] {
  return topics
    .filter((t) => t.mode === mode)
    .sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** Renumbers each mode 1..n in its current order, keeping the file order otherwise. */
export function normalisePriorities(topics: readonly Topic[]): Topic[] {
  const rank = new Map<string, number>();
  for (const m of MODES) byPriority(topics, m).forEach((t, i) => rank.set(t.id, i + 1));
  return topics.map((t) => ({ ...t, priority: rank.get(t.id) ?? t.priority }));
}

const lastPriority = (topics: readonly Topic[], mode: Mode) =>
  topics.filter((t) => t.mode === mode).reduce((max, t) => Math.max(max, t.priority), 0);

/** A new topic from the admin: always a proposal, last in its mode. */
export function createTopic(topics: readonly Topic[], input: NewTopicInput, id: string, today: string): OpResult {
  const topic: Topic = Topic.parse({
    id,
    topic: input.topic,
    mode: input.mode,
    angle: input.angle,
    sources: input.sources,
    status: "proposed",
    priority: lastPriority(topics, input.mode) + 1,
    createdAt: today,
  });
  const next = normalisePriorities([...topics, topic]);
  return { ok: true, topics: next, topic: next.find((t) => t.id === id)! };
}

export function applyPatch(topics: readonly Topic[], id: string, patch: PatchInput): OpResult {
  const current = topics.find((t) => t.id === id);
  if (!current) return { ok: false, error: "not_found" };
  let next: Topic[];
  if (patch.action === "status") {
    if (!canTransition(current.status, patch.status)) return { ok: false, error: "illegal_transition" };
    next = topics.map((t) => (t.id === id ? { ...t, status: patch.status } : t));
  } else if (patch.action === "edit") {
    const { action: _action, ...fields } = patch;
    const moved = fields.mode && fields.mode !== current.mode;
    const updated: Topic = {
      ...current,
      ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)),
      ...(moved ? { priority: lastPriority(topics, fields.mode!) + 1 } : {}),
    };
    next = topics.map((t) => (t.id === id ? Topic.parse(updated) : t));
  } else {
    const order = byPriority(topics, current.mode);
    const i = order.findIndex((t) => t.id === id);
    const j = patch.direction === "up" ? i - 1 : i + 1;
    if (j >= 0 && j < order.length) [order[i], order[j]] = [order[j], order[i]];
    const rank = new Map(order.map((t, k) => [t.id, k + 1]));
    next = topics.map((t) => (rank.has(t.id) ? { ...t, priority: rank.get(t.id)! } : t));
  }
  next = normalisePriorities(next);
  return { ok: true, topics: next, topic: next.find((t) => t.id === id)! };
}

/** The topic the weekly pipeline (E3) writes next in a mode: the first accepted one, or null. */
export function nextAccepted(topics: readonly Topic[], mode: Mode): Topic | null {
  return byPriority(topics, mode).find((t) => t.status === "accepted") ?? null;
}
