// Tags that meant the same thing were merged into one; the old tag's pages redirect to the tag that stays.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getPublished } from "@/lib/items";
import { MERGED_TAGS, MERGED_TAG_REDIRECTS } from "@/lib/redirects";

const registry = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../content/tags.json"), "utf8"));

describe("merged tags", () => {
  it.each(MERGED_TAGS)("$from is gone from $mode and $to has a page to land on", ({ mode, from, to }) => {
    expect(registry[mode]).not.toContain(from);
    expect(registry[mode]).toContain(to);
    const published = getPublished();
    expect(published.some((i) => i.tags.includes(from))).toBe(false); // the cross-mode page redirects too
    expect(published.some((i) => i.mode === mode && i.tags.includes(to))).toBe(true);
  });

  it("the mode page, its Markdown twin and the cross-mode page each redirect permanently", () => {
    expect(MERGED_TAG_REDIRECTS).toHaveLength(MERGED_TAGS.length * 3);
    expect(MERGED_TAG_REDIRECTS.slice(-3)).toEqual(
      [
        ["/together/tags/vibe%20coding", `/together/tags/${encodeURIComponent("וייב קודינג")}/`],
        ["/together/tags/vibe%20coding.md", `/together/tags/${encodeURIComponent("וייב קודינג")}.md`],
        ["/tags/vibe%20coding", `/tags/${encodeURIComponent("וייב קודינג")}/`],
      ].map(([source, destination]) => ({ source, destination, permanent: true })),
    );
  });
});
