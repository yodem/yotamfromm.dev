import { expect, test } from "@playwright/test";
import { XMLParser } from "fast-xml-parser";
import { getItems, getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { FEEDS } from "../../src/lib/rss";

const parser = new XMLParser({ ignoreAttributes: false, processEntities: true });

for (const feed of FEEDS) {
  test(`/rss/${feed}.xml: 200, XML, ${feed === "developer" ? "English" : "Hebrew"}, published items only, no email`, async ({ request }) => {
    const res = await request.get(`/rss/${feed}.xml`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/xml/);
    const text = await res.text();
    expect(text).not.toContain("@");
    const doc = parser.parse(text);
    expect(doc.rss?.["@_version"]).toBe("2.0");
    expect(doc.rss.channel.language).toBe(feed === "developer" ? "en" : "he"); // r12: the developer feed is English
    const items = [doc.rss.channel.item ?? []].flat();
    const want = getPublished(feed === "all" ? {} : { mode: feed });
    expect(items.map((i: { link: string }) => new URL(i.link).pathname).sort()).toEqual(want.map(itemPath).sort());
    for (const d of getItems({ includeDrafts: true }).filter((i) => i.status === "draft")) expect(text).not.toContain(itemPath(d));
  });
}
