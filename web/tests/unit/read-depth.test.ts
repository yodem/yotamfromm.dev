import { describe, expect, it } from "vitest";
import { ackSent75, bodyEndInView, COMPLETE_AFTER_MS, INITIAL_READ_STATE, nextReadEvents, type ReadInput, type ReadState } from "@/lib/analytics/read-depth";

// A 1000px body whose top is at 500 in the document; the viewport bottom says how far the reader has got.
const at = (viewportBottom: number, over: Partial<ReadInput> = {}): ReadInput => ({
  top: 500,
  height: 1000,
  viewportBottom,
  endInView: false,
  visible: true,
  elapsedMs: 1000,
  ...over,
});
const percents = (events: { percent?: string; name: string }[]) => events.map((e) => e.percent);

describe("nextReadEvents", () => {
  it("sends nothing above the article", () => {
    const r = nextReadEvents(INITIAL_READ_STATE, at(400));
    expect(r.events).toEqual([]);
  });

  it("sends 25 and 50 at 60%", () => {
    const r = nextReadEvents(INITIAL_READ_STATE, at(1100));
    expect(r.events).toEqual([
      { name: "article_progress", percent: "25" },
      { name: "article_progress", percent: "50" },
    ]);
  });

  it("does not repeat milestones when scrolling back and forth", () => {
    let s: ReadState = INITIAL_READ_STATE;
    const sent: unknown[] = [];
    for (const vb of [1100, 600, 1100, 700, 1300, 1100, 1300]) {
      const r = nextReadEvents(s, at(vb));
      s = r.state;
      sent.push(...r.events);
    }
    expect(percents(sent as { percent?: string; name: string }[])).toEqual(["25", "50", "75"]);
  });

  it("a short article fully in view on load sends 25, 50 and 75, and complete only after 15 s", () => {
    const first = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: true, elapsedMs: 100 }));
    expect(percents(first.events)).toEqual(["25", "50", "75"]);
    expect(first.events.some((e) => e.name === "article_complete")).toBe(false);
    const late = nextReadEvents(ackSent75(first.state), at(2000, { endInView: true, elapsedMs: COMPLETE_AFTER_MS }));
    expect(late.events).toEqual([{ name: "article_complete" }]);
  });

  it("complete fires once", () => {
    const a = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: true, elapsedMs: 20000 }));
    expect(a.events.map((e) => e.name)).toEqual(["article_progress", "article_progress", "article_progress"]);
    const b = nextReadEvents(ackSent75(a.state), at(2000, { endInView: true, elapsedMs: 25000 }));
    expect(b.events).toEqual([{ name: "article_complete" }]);
    const c = nextReadEvents(b.state, at(2000, { endInView: true, elapsedMs: 30000 }));
    expect(c.events).toEqual([]);
  });

  it("75 sent but not acknowledged (it did not pass the send gate): no complete, and 75 is not replayed", () => {
    const a = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: true, elapsedMs: 20000 }));
    const b = nextReadEvents(a.state, at(2000, { endInView: true, elapsedMs: 60000 }));
    expect(b.events).toEqual([]);
    expect(b.state.complete).toBe(false);
  });

  it("75 acknowledged: complete fires", () => {
    const a = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: true, elapsedMs: 20000 }));
    const acked = ackSent75(a.state);
    expect(acked.acked75).toBe(true);
    const b = nextReadEvents(acked, at(2000, { endInView: true, elapsedMs: 20000 }));
    expect(b.events).toEqual([{ name: "article_complete" }]);
  });

  it("complete never fires before 75", () => {
    const r = nextReadEvents(INITIAL_READ_STATE, at(1100, { endInView: true, elapsedMs: 60000 }));
    expect(r.events.some((e) => e.name === "article_complete")).toBe(false);
  });

  it("complete needs the end in view", () => {
    const r = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: false, elapsedMs: 60000 }));
    expect(r.events.some((e) => e.name === "article_complete")).toBe(false);
  });

  it("complete does not fire while the page is hidden, and fires once it is visible again", () => {
    const hidden = nextReadEvents(INITIAL_READ_STATE, at(2000, { endInView: true, visible: false, elapsedMs: 60000 }));
    expect(hidden.events.some((e) => e.name === "article_complete")).toBe(false);
    const shown = nextReadEvents(ackSent75(hidden.state), at(2000, { endInView: true, visible: true, elapsedMs: 61000 }));
    expect(shown.events).toEqual([{ name: "article_complete" }]);
  });

  it("height 0 sends nothing", () => {
    const r = nextReadEvents(INITIAL_READ_STATE, at(5000, { height: 0, endInView: true, elapsedMs: 60000 }));
    expect(r.events).toEqual([]);
    expect(r.state).toEqual(INITIAL_READ_STATE);
  });
});

describe("bodyEndInView (from the body's own rectangle, no sentinel)", () => {
  it("is false while the body's bottom edge is below the viewport", () => {
    expect(bodyEndInView({ bottom: 1500, height: 1000 }, 800)).toBe(false);
  });
  it("is true once the bottom edge is inside the viewport, or scrolled past", () => {
    expect(bodyEndInView({ bottom: 700, height: 1000 }, 800)).toBe(true);
    expect(bodyEndInView({ bottom: -50, height: 1000 }, 800)).toBe(true);
  });
  it("is false for an empty or unmeasured body", () => {
    expect(bodyEndInView({ bottom: 0, height: 0 }, 800)).toBe(false);
  });
});
