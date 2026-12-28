import { describe, expect, it } from "vitest";
import { XMLParser } from "fast-xml-parser";
import { getPublished } from "@/lib/items";
import { FEEDS, renderFeed } from "@/lib/rss";

describe("renderFeed", () => {
  const xml = renderFeed("all");
  const doc = new XMLParser().parse(xml);

  it("parses as RSS 2.0, in Hebrew", () => {
    expect(doc.rss.channel.title).toBeTruthy();
    expect(doc.rss.channel.language).toBe("he");
  });
  it("the all feed has one item per published item; a mode feed only its mode", () => {
    expect([doc.rss.channel.item].flat()).toHaveLength(getPublished().length);
    const dev = [new XMLParser().parse(renderFeed("developer")).rss.channel.item].flat();
    expect(dev).toHaveLength(getPublished({ mode: "developer" }).length);
    expect(dev.every((i: { link: string }) => i.link.includes("/developer/"))).toBe(true);
  });
  it("never contains the contact address or a locale prefix", () => {
    for (const f of FEEDS) {
      expect(renderFeed(f)).not.toContain("yotamfromm123@gmail.com");
      expect(renderFeed(f)).not.toMatch(/\/(en|he)\//);
    }
  });
  it("escapes XML in titles", () => {
    expect(xml).not.toMatch(/<title>[^<]*&[^a-z#]/);
  });
});
