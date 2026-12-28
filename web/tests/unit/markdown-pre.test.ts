// r11: a code block can scroll sideways on a phone, so it must take keyboard focus (axe scrollable-region-focusable).
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../../src/lib/markdown";

describe("code blocks", () => {
  it("are focusable, and nothing else gains a tab stop", async () => {
    const html = await renderMarkdown("פסקה עם `קוד`.\n\n```\nnpx something --with a-very-long-flag\n```\n");
    expect(html).toContain('<pre tabindex="0">');
    expect(html.match(/tabindex/g)).toHaveLength(1);
  });
});
