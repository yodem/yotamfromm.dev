// Search Console, 2026-11-09: the twins of Hebrew pages answered 500 (a raw Hebrew canonical in the Link header), and a
// twin under a section announced "<page>.md.md", an endless chain of junk URLs.
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { encodeNonAscii, textResponse, MARKDOWN_TYPE } from "@/lib/agents/respond";
import proxy from "@/proxy";

describe("twin response headers", () => {
  it("answers a Hebrew page's twin with a percent-encoded canonical", () => {
    const res = textResponse("x", MARKDOWN_TYPE, "/philosopher/tags/אברהם/");
    expect(res.status).toBe(200);
    expect(res.headers.get("link")).toContain("/philosopher/tags/%D7%90%D7%91%D7%A8%D7%94%D7%9D/>");
  });
  it("leaves an already-encoded URL as it is", () => {
    expect(encodeNonAscii("https://a.b/tags/%D7%90/")).toBe("https://a.b/tags/%D7%90/");
  });
});

describe("proxy Link header", () => {
  const link = (path: string) => proxy(new NextRequest(`https://yotamfromm.dev${path}`)).headers.get("link");
  it("announces the twins of a page", () => {
    expect(link("/philosopher/posts/x/")).toContain("</philosopher/posts/x.md>");
  });
  it("announces nothing on a twin itself", () => {
    expect(link("/philosopher/posts/x.md")).toBeNull();
  });
});
