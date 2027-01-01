// An estimated date is printed as month only in the Markdown twin and the exports' meta line.
import { describe, expect, it } from "vitest";
import { metaLines } from "@/lib/agents/exporter";
import { itemDescription, itemMarkdown } from "@/lib/agents/markdown";
import type { Item } from "@/lib/schema";

const item = {
  mode: "together", type: "post", slug: "x", title: "T", summary: "", category: "judaism-and-technology", tags: [], lang: "he",
  status: "published", publishedAt: "2025-02-15", createdAt: "2025-02-15", createdApprox: true, body: "Body.",
} as unknown as Item;
const exact = { ...item, createdApprox: undefined };

describe("an estimated date", () => {
  it("prints as YYYY-MM in the twin, the fallback description and the export meta line", () => {
    const md = itemMarkdown(item);
    expect(md).toMatch(/^date: 2025-02$/m);
    expect(itemDescription(item)).toMatch(/, 2025-02$/);
    expect(metaLines({ path: "/together/posts/x/", title: "T", description: "", markdown: md, item })[0]).toMatch(/ 2025-02$/);
  });

  it("a publication day that differs from the estimated creation date prints in full", () => {
    const later = { ...item, publishedAt: "2026-10-22" };
    expect(itemMarkdown(later)).toMatch(/^date: 2026-10-22$/m);
    expect(itemDescription(later)).toMatch(/, 2026-10-22$/);
  });

  it("an exact date prints in full", () => {
    expect(itemMarkdown(exact)).toMatch(/^date: 2025-02-15$/m);
  });
});
