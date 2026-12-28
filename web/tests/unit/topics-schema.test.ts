import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  applyPatch,
  byPriority,
  canTransition,
  createTopic,
  nextAccepted,
  PatchInput,
  Topic,
  TOPIC_STATUSES,
  TRANSITIONS,
  type Topic as T,
} from "../../src/lib/topics/schema";
import { parseTopics, serialiseTopics, TopicsFileError } from "../../src/lib/topics/store";

// E1: the topic backlog's schema, its status machine and the committed seed file.
const base: T = {
  id: "a",
  topic: "נושא",
  mode: "developer",
  angle: "",
  priority: 1,
  status: "proposed",
  sources: [],
  createdAt: "2026-10-24",
};
const list = (): T[] => [
  base,
  { ...base, id: "b", priority: 2 },
  { ...base, id: "c", priority: 3 },
  { ...base, id: "p", mode: "philosopher", priority: 1 },
];

describe("Topic schema", () => {
  it("accepts a valid topic and rejects a bad status, an unknown key, a bad id and a bad date", () => {
    expect(Topic.safeParse(base).success).toBe(true);
    expect(Topic.safeParse({ ...base, status: "published" }).success).toBe(false);
    expect(Topic.safeParse({ ...base, extra: 1 }).success).toBe(false);
    expect(Topic.safeParse({ ...base, id: "Has Space" }).success).toBe(false);
    expect(Topic.safeParse({ ...base, createdAt: "24/10/2026" }).success).toBe(false);
    expect(Topic.safeParse({ ...base, priority: 0 }).success).toBe(false);
  });

  it("parses an unquoted YAML date as a string (CORE_SCHEMA), and round-trips", () => {
    const text = `version: 1\ntopics:\n  - id: a\n    topic: x\n    mode: together\n    angle: ''\n    priority: 1\n    status: proposed\n    sources: []\n    createdAt: 2026-10-24\n`;
    const file = parseTopics(text);
    expect(file.topics[0].createdAt).toBe("2026-10-24");
    expect(parseTopics(serialiseTopics(file.topics)).topics).toEqual(file.topics);
  });

  it("rejects duplicate ids, a wrong version and broken YAML with TopicsFileError", () => {
    const dup = serialiseTopics([base]).replace("topics:\n", "topics:\n  - " + JSON.stringify(base) + "\n");
    expect(() => parseTopics(dup)).toThrow(TopicsFileError);
    expect(() => parseTopics("version: 2\ntopics: []\n")).toThrow(TopicsFileError);
    expect(() => parseTopics("version: [1\n")).toThrow(TopicsFileError);
    expect(parseTopics("").topics).toEqual([]);
  });

  it("the patch input is a strict allowlist", () => {
    expect(PatchInput.safeParse({ action: "status", status: "accepted" }).success).toBe(true);
    expect(PatchInput.safeParse({ action: "status", status: "accepted", priority: 1 }).success).toBe(false);
    expect(PatchInput.safeParse({ action: "edit", status: "accepted" }).success).toBe(false);
    expect(PatchInput.safeParse({ action: "move", direction: "left" }).success).toBe(false);
  });
});

describe("status transitions", () => {
  it("allow only the table's moves", () => {
    expect(canTransition("proposed", "accepted")).toBe(true);
    expect(canTransition("proposed", "rejected")).toBe(true);
    expect(canTransition("proposed", "drafted")).toBe(false);
    expect(canTransition("accepted", "in-progress")).toBe(true);
    expect(canTransition("in-progress", "drafted")).toBe(true);
    expect(canTransition("drafted", "proposed")).toBe(false);
    expect(canTransition("rejected", "accepted")).toBe(false);
    expect(canTransition("rejected", "proposed")).toBe(true);
    for (const s of TOPIC_STATUSES) expect(TRANSITIONS[s]).not.toContain(s);
  });

  it("applyPatch refuses an illegal move and an unknown id, and changes nothing", () => {
    const l = list();
    expect(applyPatch(l, "a", { action: "status", status: "drafted" })).toEqual({ ok: false, error: "illegal_transition" });
    expect(applyPatch(l, "zz", { action: "status", status: "accepted" })).toEqual({ ok: false, error: "not_found" });
    expect(l[0].status).toBe("proposed");
  });

  it("walks proposed → accepted → in-progress → drafted", () => {
    let l = list();
    for (const s of ["accepted", "in-progress", "drafted"] as const) {
      const r = applyPatch(l, "a", { action: "status", status: s });
      if (!r.ok) throw new Error(r.error);
      expect(r.topic.status).toBe(s);
      l = r.topics;
    }
  });
});

describe("priority", () => {
  it("a new topic is a proposal, last in its mode", () => {
    const r = createTopic(list(), { topic: "חדש", mode: "developer", angle: "", sources: [] }, "n", "2026-10-25");
    if (!r.ok) throw new Error();
    expect(r.topic).toMatchObject({ status: "proposed", priority: 4, createdAt: "2026-10-25" });
  });

  it("move up/down swaps within the mode only and renumbers 1..n", () => {
    const r = applyPatch(list(), "c", { action: "move", direction: "up" });
    if (!r.ok) throw new Error();
    expect(byPriority(r.topics, "developer").map((t) => t.id)).toEqual(["a", "c", "b"]);
    expect(byPriority(r.topics, "developer").map((t) => t.priority)).toEqual([1, 2, 3]);
    expect(r.topics.find((t) => t.id === "p")!.priority).toBe(1);
    const top = applyPatch(list(), "a", { action: "move", direction: "up" }); // already first: no change
    if (!top.ok) throw new Error();
    expect(byPriority(top.topics, "developer").map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("changing a topic's mode puts it last there and closes the gap it left", () => {
    const r = applyPatch(list(), "a", { action: "edit", mode: "philosopher" });
    if (!r.ok) throw new Error();
    expect(byPriority(r.topics, "philosopher").map((t) => [t.id, t.priority])).toEqual([["p", 1], ["a", 2]]);
    expect(byPriority(r.topics, "developer").map((t) => [t.id, t.priority])).toEqual([["b", 1], ["c", 2]]);
  });

  it("nextAccepted is the first accepted topic by priority", () => {
    const l = list().map((t) => (t.id === "a" ? t : { ...t, status: "accepted" as const }));
    expect(nextAccepted(l, "developer")?.id).toBe("b");
    expect(nextAccepted(list(), "together")).toBeNull();
  });
});

describe("content/topics.yaml (the committed file)", () => {
  const file = parseTopics(fs.readFileSync(path.join(process.cwd(), "content", "topics.yaml"), "utf8"));
  it("parses, and every seed is still a proposal", () => {
    expect(file.topics.length).toBeGreaterThan(0);
    for (const t of file.topics.filter((t) => t.id.startsWith("gap-"))) expect(t.status).toBe("proposed");
  });
  it("every item path it cites exists (no invented sources)", () => {
    const repo = path.resolve(process.cwd(), "..");
    for (const t of file.topics)
      for (const s of t.sources.filter((s) => s.startsWith("web/content/")))
        expect(fs.existsSync(path.join(repo, s.split("#")[0])), s).toBe(true);
  });
  it("priorities run 1..n within each mode", () => {
    for (const m of ["developer", "together", "philosopher"] as const)
      expect(byPriority(file.topics, m).map((t) => t.priority)).toEqual(byPriority(file.topics, m).map((_, i) => i + 1));
  });
});
