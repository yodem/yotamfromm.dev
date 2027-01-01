// r6 G12: every item is published except those with a private-data flag; nothing published trips the safety gate;
// no published item carries the placeholder date.
import { describe, expect, it } from "vitest";
import { checkSafety, loadPatterns } from "@/lib/cms/safety";
import { getItems } from "@/lib/items";

const PERSONAL: string[] = []; // personal-detail: none left (yahadutechnologia-01 and -13 published by Yotam in admin, 2026-11-03; israel-wars-final-essay, 2026-12-03)
// r8 D5: the three projects Yotam hid were moved to content/trash by him in admin (2026-11-05), so none is held here.
const HELD = [...PERSONAL];

describe("G12 publish", () => {
  const all = getItems({ includeDrafts: true });

  it("only the personal-detail items stay draft (pipeline drafts await Yotam's approval and are not counted)", () => {
    const drafts = all.filter((i) => i.status === "draft" && i.source?.kind !== "pipeline");
    expect(drafts.map((i) => i.slug).sort()).toEqual([...HELD].sort());
  });

  it("no item has the 2000-01-01 placeholder date", () => {
    for (const i of all) expect(i.publishedAt, i.slug).not.toBe("2000-01-01");
  });

  it("every published item passes the publish-time safety gate (title, summary, abstract, category, tags, body)", () => {
    const patterns = loadPatterns();
    expect(patterns).not.toBeNull();
    for (const i of all.filter((x) => x.status === "published")) {
      const live = [i.title, i.summary, i.abstract, i.category, ...i.tags, i.body].join("\n");
      expect(checkSafety(live, patterns), i.slug).toEqual({ ok: true });
    }
  });

  it("the Drive-modified dates are recorded in the source note", () => {
    for (const i of all.filter((x) => x.source?.ref?.startsWith("1NI5-Vpd") && x.publishedAt === "2026-09-18"))
      // an estimate that falls on that day says it is an estimate instead
      expect(i.source?.note, i.slug).toMatch(i.createdApprox ? /date estimated from the text and the series order/ : /date-from-drive-modified/);
  });
});
