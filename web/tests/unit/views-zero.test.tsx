import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// ViewCount reads the count in the browser; stub useState/useEffect so the component renders with a known count.
async function render(count: number | null) {
  vi.resetModules();
  vi.doMock("react", async (orig) => {
    const real = (await orig()) as typeof import("react");
    return { ...real, default: real, useState: () => [count, () => {}], useEffect: () => {} };
  });
  const { ViewCount } = await import("@/components/engagement/ViewCount");
  return renderToStaticMarkup(<ViewCount mode="developer" slug="x" />);
}

describe("ViewCount", () => {
  it("renders nothing for 0 and for unknown, and the label for a positive count", async () => {
    expect(await render(0)).toBe("");
    expect(await render(null)).toBe("");
    expect(await render(3)).toContain("3 צפיות");
  });
});
