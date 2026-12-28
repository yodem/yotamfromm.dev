import { describe, expect, it } from "vitest";
import { linkify, safeHref } from "@/lib/comments/linkify";

describe("safeHref", () => {
  it("allows http, https and mailto only", () => {
    expect(safeHref("https://a.example/x")).toBe("https://a.example/x");
    expect(safeHref("http://a.example")).toBe("http://a.example/");
    expect(safeHref("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,<b>")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
  });
});

describe("linkify", () => {
  it("splits text and links, trimming trailing punctuation", () => {
    expect(linkify("see https://a.example/x, ok")).toEqual([
      { type: "text", value: "see " },
      { type: "link", href: "https://a.example/x", label: "https://a.example/x" },
      { type: "text", value: ", ok" },
    ]);
  });
  it("leaves javascript: as text", () => {
    expect(linkify("javascript:alert(1)")).toEqual([{ type: "text", value: "javascript:alert(1)" }]);
  });
  it("leaves HTML as text", () => {
    expect(linkify("<img src=x onerror=alert(1)>")).toEqual([{ type: "text", value: "<img src=x onerror=alert(1)>" }]);
  });
});
