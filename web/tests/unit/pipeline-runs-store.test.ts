import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import {
  approvedOutline,
  canTransition,
  isoWeek,
  LEASE_MS,
  MAX_RUNS_PER_WEEK,
  scheduledStage,
  thesisFile,
} from "../../src/lib/pipeline-runs/stages";
import { createRunStore, type RunStore } from "../../src/lib/pipeline-runs/store";

// The run table (E7): caps, no double runs, leases and stage transitions are enforced by the database.
const T0 = new Date("2026-10-26T05:00:00Z"); // Monday 07:00 Jerusalem (UTC+2 after DST ends)
const W = isoWeek(T0);
const topic = (n: number) => ({ key: `t${n}`, title: `נושא ${n}`, slug: `topic-${n}` });
let store: RunStore;
// each test boots a fresh in-process Postgres (PGlite) and migrates it; under a busy full run that passes 5 s
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

beforeEach(async () => {
  store = createRunStore(await createPgliteClient());
});

async function proposal(mode: "developer" | "together" | "philosopher", n: number, now = T0) {
  const c = await store.claim({ week: W, mode, stage: 1, trigger: "schedule", topic: topic(n) }, now);
  if (!c.ok) throw new Error(c.reason);
  await store.finish(c.run.id, { status: "awaiting-approval", tokens: 10, proposal: { thesis: "הצעה", outline: "- [ ] א" } }, now);
  return c.run.id;
}

describe("claim", () => {
  it("one running run at a time", async () => {
    const a = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "schedule", topic: topic(1) }, T0);
    expect(a.ok).toBe(true);
    const b = await store.claim({ week: W, mode: "together", stage: 1, trigger: "schedule", topic: topic(2) }, T0);
    expect(b).toEqual({ ok: false, reason: "busy" });
  });

  it("no second live stage 1 for the same mode and week, and no topic twice", async () => {
    await proposal("developer", 1);
    expect(await store.claim({ week: W, mode: "developer", stage: 1, trigger: "manual", topic: topic(9) }, T0)).toEqual({ ok: false, reason: "duplicate" });
    expect(await store.claim({ week: W, mode: "together", stage: 1, trigger: "manual", topic: topic(1) }, T0)).toEqual({ ok: false, reason: "topic-used" });
    expect(await store.usedTopics()).toEqual(["t1"]);
  });

  it("a rejected proposal frees the mode and the topic (the cap still counts it)", async () => {
    const id = await proposal("developer", 1);
    expect((await store.reject(id, T0))?.status).toBe("rejected");
    const again = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "manual", topic: topic(1) }, T0);
    expect(again.ok).toBe(true);
    expect(await store.weekCount(W)).toBe(2);
  });

  it(`stops at MAX_RUNS_PER_WEEK (${MAX_RUNS_PER_WEEK}) claims a week, failed runs included`, async () => {
    for (let i = 0; i < MAX_RUNS_PER_WEEK; i++) {
      const c = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "manual", topic: topic(i) }, T0);
      expect(c.ok).toBe(true);
      if (c.ok) await store.finish(c.run.id, { status: "failed", tokens: 0, error: "x" }, T0);
    }
    expect(await store.claim({ week: W, mode: "together", stage: 1, trigger: "manual", topic: topic(99) }, T0)).toEqual({ ok: false, reason: "cap" });
    // another week is a fresh budget
    const next = new Date(T0.getTime() + 7 * 86_400_000);
    expect((await store.claim({ week: isoWeek(next), mode: "together", stage: 1, trigger: "schedule", topic: topic(99) }, next)).ok).toBe(true);
  });

  it("a crashed run (lease lapsed) is marked failed by the next claim, which then runs", async () => {
    const a = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "schedule", topic: topic(1) }, T0);
    expect(a.ok).toBe(true);
    const later = new Date(T0.getTime() + LEASE_MS + 1_000);
    expect(await store.heartbeat(a.ok ? a.run.id : 0, 5, later)).toBe(false);
    const b = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "manual", topic: topic(1) }, later);
    expect(b.ok).toBe(true);
    const old = await store.get(a.ok ? a.run.id : 0);
    expect(old).toMatchObject({ status: "failed", error: "lease-expired" });
  });

  it("a heartbeat inside the lease keeps the run alive", async () => {
    const a = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "schedule", topic: topic(1) }, T0);
    const mid = new Date(T0.getTime() + LEASE_MS - 1_000);
    expect(await store.heartbeat(a.ok ? a.run.id : 0, 500, mid)).toBe(true);
    const later = new Date(T0.getTime() + LEASE_MS + 1_000);
    expect(await store.claim({ week: W, mode: "together", stage: 1, trigger: "schedule", topic: topic(2) }, later)).toEqual({ ok: false, reason: "busy" });
  });
});

describe("stage transitions", () => {
  it("stage 2 needs an approved stage 1 of its mode, takes its topic, and runs once per approval", async () => {
    expect(await store.claim({ week: W, mode: "developer", stage: 2, trigger: "schedule" }, T0)).toEqual({ ok: false, reason: "no-approved-outline" });
    const id = await proposal("developer", 1);
    expect(await store.claim({ week: W, mode: "developer", stage: 2, trigger: "schedule" }, T0)).toEqual({ ok: false, reason: "no-approved-outline" });
    expect((await store.approve(id, "התזה שלי", "- [x] א\n", T0))?.status).toBe("approved");
    const two = await store.claim({ week: W, mode: "developer", stage: 2, trigger: "schedule" }, T0);
    expect(two.ok && two.run).toMatchObject({ stage: 2, parentId: id, slug: "topic-1", topicKey: "t1" });
    if (!two.ok) return;
    const done = await store.finish(
      two.run.id,
      { status: "draft-ready", tokens: 99, draft: { title: "כותרת", path: "web/content/items/developer/topic-1.md", markdown: "status: draft", previewUrl: null } },
      T0,
    );
    expect(done?.status).toBe("draft-ready");
    expect(await store.claim({ week: W, mode: "developer", stage: 2, trigger: "manual" }, T0)).toEqual({ ok: false, reason: "no-approved-outline" });
  });

  it("finish only moves a running run to a status of its stage", async () => {
    const c = await store.claim({ week: W, mode: "developer", stage: 1, trigger: "schedule", topic: topic(1) }, T0);
    if (!c.ok) throw new Error("claim");
    expect(await store.finish(c.run.id, { status: "draft-ready", tokens: 0 }, T0)).toBeNull();
    expect(await store.finish(c.run.id, { status: "approved", tokens: 0 }, T0)).toBeNull();
    expect((await store.finish(c.run.id, { status: "awaiting-approval", tokens: 1 }, T0))?.status).toBe("awaiting-approval");
    expect(await store.finish(c.run.id, { status: "failed", tokens: 1 }, T0)).toBeNull(); // no longer running
  });

  it("approve and reject only act on a proposal awaiting approval", async () => {
    const id = await proposal("together", 1);
    expect(await store.approve(id, "ת", "- [x] א", T0)).not.toBeNull();
    expect(await store.approve(id, "ת", "- [x] א", T0)).toBeNull();
    expect(await store.reject(id, T0)).toBeNull();
  });

  it("the transition table matches", () => {
    expect(canTransition(1, "running", "awaiting-approval")).toBe(true);
    expect(canTransition(1, "awaiting-approval", "approved")).toBe(true);
    expect(canTransition(1, "running", "draft-ready")).toBe(false);
    expect(canTransition(2, "running", "draft-ready")).toBe(true);
    expect(canTransition(2, "running", "awaiting-approval")).toBe(false);
    expect(canTransition(2, "draft-ready", "running")).toBe(false);
  });
});

describe("approval helpers and schedule", () => {
  it("approvedOutline keeps ticked claims and notes, cuts unticked claims with their continuation lines", () => {
    const r = approvedOutline("# מתווה\n- [x] א (evidence: e1)\n- [ ] ב\n  פירוט של ב\n- [X] ג\n");
    expect(r).toEqual({ ok: true, outline: "# מתווה\n- [x] א (evidence: e1)\n- [X] ג\n", claims: 2 });
    expect(approvedOutline("- [ ] א\n- [ ] ב")).toEqual({ ok: false, reason: "no-approved-claim" });
  });

  it("thesisFile writes the markers thesis-check reads", () => {
    expect(thesisFile("  התזה שלי. ", "2026-10-26")).toBe("# Thesis (Yotam, verbatim, 2026-10-26)\n<!-- thesis:start -->\nהתזה שלי.\n<!-- thesis:end -->\n");
  });

  it("Monday is stage 1, Thursday stage 2, in Jerusalem time; other days catch up the stage due", () => {
    expect(scheduledStage(T0)).toBe(1);
    expect(scheduledStage(new Date("2026-10-29T05:00:00Z"))).toBe(2);
    expect(scheduledStage(new Date("2026-10-27T05:00:00Z"))).toBe(1); // Tuesday catch-up after downtime
    expect(scheduledStage(new Date("2026-11-01T05:00:00Z"))).toBe(2); // Sunday
    // Sunday 23:30 UTC is already Monday in Jerusalem
    expect(scheduledStage(new Date("2026-10-25T23:30:00Z"))).toBe(1);
  });

  it("stage 1 and stage 2 of a week share the ISO week", () => {
    expect(isoWeek(T0)).toBe("2026-W44");
    expect(isoWeek(new Date("2026-10-29T05:00:00Z"))).toBe("2026-W44");
    expect(isoWeek(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
  });
});
