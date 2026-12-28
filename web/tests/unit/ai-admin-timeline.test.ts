import { describe, expect, it } from "vitest";
import { aiT } from "../../src/components/admin/ai/copy";
import { groupLoops, loopTimeline, waitingOn, type RunLike } from "../../src/components/admin/ai/loop-steps";

// G24: the admin "AI" loop timeline (research → thesis → outline → draft → checks → cover → publish approval).
const run = (over: Partial<RunLike> & Pick<RunLike, "id" | "stage" | "status">): RunLike => ({
  parentId: null,
  topicKey: "id:t",
  error: null,
  ...over,
});

describe("groupLoops", () => {
  it("pairs stage 2 with its stage 1, keeps the newest retry, newest loop first", () => {
    const loops = groupLoops([
      run({ id: 5, stage: 2, status: "draft-ready", parentId: 1 }),
      run({ id: 4, stage: 1, status: "awaiting-approval" }),
      run({ id: 3, stage: 2, status: "failed", parentId: 1 }),
      run({ id: 2, stage: 2, status: "draft-ready", parentId: 99 }),
      run({ id: 1, stage: 1, status: "approved" }),
    ]);
    expect(loops.map((l) => [l.first?.id ?? null, l.second?.id ?? null])).toEqual([
      [1, 5],
      [4, null],
      [null, 2],
    ]);
  });
});

describe("loopTimeline", () => {
  it("a running stage 1 without its folder: research is live", () => {
    const s = loopTimeline({ key: "a", first: run({ id: 1, stage: 1, status: "running" }), second: null });
    expect(s).toMatchObject({ research: "active", thesis: "pending", draft: "pending", publish: "pending" });
  });

  it("a running stage 1 with sources.md written: the thesis is live", () => {
    const s = loopTimeline({ key: "a", first: run({ id: 1, stage: 1, status: "running" }), second: null }, new Set(["sources.md"]));
    expect(s).toMatchObject({ research: "done", thesis: "active", outline: "pending" });
  });

  it("awaiting approval: thesis and outline wait for Yotam", () => {
    const s = loopTimeline({ key: "a", first: run({ id: 1, stage: 1, status: "awaiting-approval" }), second: null });
    expect(s).toMatchObject({ research: "done", thesis: "waiting", outline: "waiting", draft: "pending" });
    expect(waitingOn(s)).toBe("thesis");
  });

  it("rejected and failed runs stop the loop", () => {
    expect(loopTimeline({ key: "a", first: run({ id: 1, stage: 1, status: "rejected" }), second: null })).toMatchObject({
      thesis: "stopped",
      publish: "stopped",
    });
    const f = loopTimeline({ key: "a", first: run({ id: 1, stage: 1, status: "failed" }), second: null }, new Set(["sources.md"]));
    expect(f).toMatchObject({ research: "done", thesis: "failed", outline: "stopped", draft: "stopped" });
  });

  it("draft ready: publish approval waits; a checks note shows as warn; published is done", () => {
    const loop = {
      key: "a",
      first: run({ id: 1, stage: 1, status: "approved" }),
      second: run({ id: 2, stage: 2, status: "draft-ready", parentId: 1, error: "checks: facts: unverified numbers" }),
    };
    const s = loopTimeline(loop);
    expect(s).toMatchObject({ outline: "done", draft: "done", checks: "warn", cover: "done", publish: "waiting" });
    expect(waitingOn(s)).toBe("publish");
    expect(loopTimeline(loop, null, true).publish).toBe("done");
  });

  it("a stage 2 that failed at the checks", () => {
    const s = loopTimeline(
      { key: "a", first: run({ id: 1, stage: 1, status: "approved" }), second: run({ id: 2, stage: 2, status: "over-budget", parentId: 1 }) },
      new Set(["sources.md", "thesis.proposed.md", "outline.md", "draft.md"]),
    );
    expect(s).toMatchObject({ draft: "done", checks: "failed", cover: "stopped", publish: "stopped" });
  });
});

describe("copy", () => {
  it("interpolates and fails loudly on a missing key", () => {
    expect(aiT("run.budgetUsed", { pct: 40 })).toBe("40% מהתקציב");
    expect(() => aiT("run.nope")).toThrow(/missing/i);
  });
});
