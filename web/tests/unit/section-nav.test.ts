import { describe, expect, it } from "vitest";
import { currentHref } from "@/components/SectionNav";

const items = [
  { href: "/philosopher/", label: "סקירה" },
  { href: "/philosopher/articles/", label: "מאמרים" },
  { href: "/philosopher/category/talmud/", label: "תלמוד" },
  { href: "/about/", label: "אודות" },
];

describe("you-are-here (one item, the longest matching prefix)", () => {
  it.each([
    ["/philosopher/", "/philosopher/"],
    ["/philosopher/posts/x/", "/philosopher/"],
    ["/philosopher/articles/", "/philosopher/articles/"],
    ["/philosopher/articles/a", "/philosopher/articles/"],
    ["/philosopher/category/talmud/", "/philosopher/category/talmud/"],
    ["/about/", "/about/"],
  ])("%s -> %s", (path, want) => {
    expect(currentHref(path, items)).toBe(want);
  });
  it("none on pages outside every item", () => {
    expect(currentHref("/", items)).toBeUndefined();
    expect(currentHref("/developer/", items)).toBeUndefined();
  });
});
