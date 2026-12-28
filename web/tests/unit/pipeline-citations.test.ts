// Review fix 2026-10-23: a parenthetical is stripped as a citation only when it looks like one (a source part plus
// locator parts). Before, any "(text, N)" was dropped, so "הובלתי צוות (מהנדסים, 40)." had no claims and passed
// publish-check with no evidence: a way to publish an invented fact about Yotam.
import { describe, expect, it } from "vitest";
import { checkDeveloperFacts, extractClaims } from "../../scripts/content/fact-check";
import { publishCheck } from "../../scripts/content/publish-check";

const values = (md: string) => extractClaims(md).map((c) => c.value);

describe("fact-check citation stripping fails closed", () => {
  it("keeps a count hidden in a comma-and-number parenthetical", () => {
    expect(values("הובלתי צוות (מהנדסים, 40).")).toEqual(["40"]);
    expect(values("הובלתי צוות (מהנדסים, ב, 40).")).toEqual(["40"]);
    expect(values("הובלתי צוות (צוות, 40).")).toEqual(["40"]);
    expect(values("שיפרתי (ראו עמ' 12, 40 מהנדסים).")).toEqual(["40"]);
    expect(values("הובלתי צוות (בסך הכל, 40).")).toEqual(["40"]);
    expect(values("הובלתי צוות (עד כה, 40).")).toEqual(["40"]);
  });
  it("publish-check is not ready for that draft", () => {
    const body = "הובלתי צוות (מהנדסים, 40).";
    const r = publishCheck({
      item: { status: "draft", mode: "developer", source: { kind: "pipeline", ref: "content-runs/x" } },
      body,
      thesis: { ok: true },
      facts: checkDeveloperFacts(body, [], []),
    });
    expect(r.ready).toBe(false);
    expect(r.blockers.join()).toMatch(/unverified number/);
  });
  it("still strips real citations", () => {
    for (const c of [
      "(בן מימון, מורה נבוכים, עמ' 69)",
      "(בן מימון, מורה נבוכים, עמ׳ 181)",
      "(אתיקה ניקומאכית, ב, 1)",
      "(Guide, p. 12)",
      "(Guide, pp. 12-14)",
      "(שם, 184)",
      "(בראשית, יב, 3)",
      "(בראשית 12:3)",
      "(רמב\"ם, הלכות דעות, ב, ג)",
    ]) expect(values(`טענה ${c}.`), c).toEqual([]);
  });
  it("a bare (source, N) is ambiguous and is flagged rather than passed", () => {
    expect(values("טענה (בראשית, 12).")).toEqual(["12"]);
  });
});
