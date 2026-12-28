import { describe, expect, it } from "vitest";
import { JEWISH_PHILOSOPHY, leadPiece, withoutLead } from "@/components/philosopher/order";
import { getItems } from "@/lib/items";
import { PHILOSOPHER_NAV } from "@/lib/modes";

type P = { slug: string; category: string; sample: boolean };
const p = (slug: string, category: string, sample = false): P => ({ slug, category, sample });

describe("the Philosopher lead (P2: Jewish philosophy leads, the Talmud piece never does)", () => {
  it("the newest real Jewish-philosophy piece leads, even when a Talmud piece is newer", () => {
    const items = [p("stam", "talmud"), p("bible", "bible-and-interpretation"), p("ashkenazi", "medieval-jewish-philosophy")];
    expect(leadPiece(items)?.slug).toBe("ashkenazi");
  });
  it("a sample never leads when a real piece exists", () => {
    const items = [p("q", "medieval-jewish-philosophy", true), p("ros", "modern-jewish-thought")];
    expect(leadPiece(items)?.slug).toBe("ros");
  });
  it("without Jewish philosophy, the newest piece that is not Talmud leads", () => {
    expect(leadPiece([p("stam", "talmud"), p("n", "philosophy")])?.slug).toBe("n");
  });
  it("falls back to anything rather than nothing, and to undefined when empty", () => {
    expect(leadPiece([p("stam", "talmud", true)])?.slug).toBe("stam");
    expect(leadPiece([])).toBeUndefined();
  });
  it("withoutLead keeps the order of the rest", () => {
    const items = [p("a", "talmud"), p("b", "kabbalah"), p("c", "philosophy")];
    expect(withoutLead(items, items[1]).map((i) => i.slug)).toEqual(["a", "c"]);
  });
});

describe("the Philosopher lead on the real content (drafts included, as the preview shows it)", () => {
  it("is a Jewish-philosophy piece, never a war or state essay", () => {
    const lead = leadPiece(getItems({ mode: "philosopher", includeDrafts: true }).filter((i) => i.type !== "project"));
    expect(lead).toBeTruthy();
    expect(JEWISH_PHILOSOPHY.has(lead!.category), `${lead!.slug} (${lead!.category})`).toBe(true);
  });
});

describe("the Philosopher nav (P2, P3)", () => {
  it("is overview, blog, articles, with no category links", () => {
    expect(PHILOSOPHER_NAV.map((n) => n.href)).toEqual(["/philosopher/", "/philosopher/blog/", "/philosopher/articles/"]);
    expect(PHILOSOPHER_NAV.map((n) => n.label)).toEqual(["סקירה", "בלוג", "מאמרים"]);
    expect(PHILOSOPHER_NAV.some((n) => n.href.includes("/category/"))).toBe(false);
  });
});
