// Review fix: the Markdown/text twins and llms listings read category and series names from content/labels.json
// (the one source), not from the removed message namespaces; an unknown slug falls back to itself.
import { describe, expect, it } from "vitest";
import { itemMarkdown } from "@/lib/agents/markdown";
import type { Item } from "@/lib/schema";
import labels from "../../content/labels.json";

const item = (over: Partial<Item>): Item =>
  ({ mode: "developer", type: "post", lang: "en", slug: "t", title: "T", category: "c", tags: [], publishedAt: "2026-10-01", status: "published", body: "Body.", ...over }) as Item;

describe("twin labels from labels.json", () => {
  it("a developer item with a known series and category prints the English labels", () => {
    const cat = Object.keys(labels.categories).find((k) => (labels.categories as Record<string, { modes: string[] }>)[k].modes.includes("developer"))!;
    const md = itemMarkdown(item({ category: cat, series: { slug: "measured-trials", order: 1 } }));
    expect(md).toContain(`"${labels.series["measured-trials"].en}"`);
    expect(md).toContain(`"${(labels.categories as Record<string, { en: string }>)[cat].en}"`);
    expect(md).not.toContain('"measured-trials"');
  });
  it("a Hebrew item uses the he label, an unknown slug falls back to the slug", () => {
    const md = itemMarkdown(item({ mode: "philosopher", lang: "he", category: "medieval-jewish-philosophy", series: { slug: "no-such-series", order: 1 } }));
    expect(md).toContain(labels.categories["medieval-jewish-philosophy"].he);
    expect(md).toContain("no-such-series");
  });
});
