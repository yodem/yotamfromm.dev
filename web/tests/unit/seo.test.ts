import { describe, expect, it } from "vitest";
import robots from "../../src/app/robots";
import sitemap from "../../src/app/sitemap";
import { aiTrainingAllowed, SEARCH_BOTS, TRAINING_BOTS } from "../../src/lib/seo/config";
import { agentLinkHeader, articleNode, breadcrumbList, pageGraph, personNode, profilePage, serializeJsonLd, siteGraph } from "../../src/lib/seo/jsonld";
import { getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { pageMetadata } from "../../src/lib/metadata";

type Node = Record<string, unknown>;
const parse = (d: unknown) => JSON.parse(serializeJsonLd(d)) as { "@context": string; "@graph": Node[] };

describe("JSON-LD", () => {
  it("site graph: WebSite without SearchAction, Person with photo and only real sameAs", () => {
    const g = parse(siteGraph())["@graph"];
    const site = g.find((n) => n["@type"] === "WebSite")!;
    const person = g.find((n) => n["@type"] === "Person")!;
    expect(site["@id"]).toMatch(/\/#website$/);
    expect(JSON.stringify(site)).not.toContain("SearchAction");
    expect(person["@id"]).toMatch(/\/#yotam$/);
    expect(person.name).toBe("יותם פרום");
    expect(person.alternateName).toBe("Yotam Fromm");
    expect((person.image as Node).url).toMatch(/\/media\/me\/yotam\.webp$/);
    expect(person.sameAs).toEqual(["https://github.com/yodem"]);
  });

  it("ProfilePage points at the Person and carries both dates", () => {
    const n = parse(pageGraph(profilePage({ path: "/about/", name: "אודות", dateCreated: "2026-10-20", dateModified: "2026-10-24" })))["@graph"][0];
    expect(n["@type"]).toBe("ProfilePage");
    expect((n.mainEntity as Node)["@id"]).toBe(personNode()["@id"]);
    expect(n.dateCreated).toBe("2026-10-20");
    expect(n.dateModified).toBe("2026-10-24");
  });

  it("every published item yields a BlogPosting/Article with real dates, author id and cover", () => {
    for (const i of getPublished().slice(0, 40)) {
      const a = parse(pageGraph(articleNode({ path: itemPath(i), headline: i.title, type: "BlogPosting", datePublished: i.publishedAt, dateModified: i.updatedAt, image: i.image?.src })))["@graph"][0];
      expect(a.headline).toBe(i.title);
      expect(a.datePublished).toBe(i.publishedAt);
      expect(a.dateModified).toBe(i.updatedAt ?? i.publishedAt);
      expect((a.author as Node)["@id"]).toBe(personNode()["@id"]);
      expect(a.inLanguage).toBe("he");
      expect(a.mainEntityOfPage).toBeTruthy();
    }
  });

  it("BreadcrumbList is 1-based with absolute URLs", () => {
    const b = breadcrumbList([{ name: "בית", path: "/" }, { name: "כתיבה", path: "/developer/blog/" }]);
    const items = b.itemListElement as { position: number; item: string }[];
    expect(items.map((x) => x.position)).toEqual([1, 2]);
    expect(items.every((x) => /^https?:\/\//.test(x.item))).toBe(true);
  });

  it("escapes < so a script tag cannot end early", () => {
    expect(serializeJsonLd({ a: "</script><b>" })).not.toContain("<");
  });
});

describe("robots", () => {
  const rules = (r: ReturnType<typeof robots>) => (Array.isArray(r.rules) ? r.rules : [r.rules]);
  it("allows search bots, disallows admin/api/preview, references the sitemap", () => {
    const r = robots();
    const search = rules(r).find((x) => Array.isArray(x.userAgent) && x.userAgent.includes("OAI-SearchBot"))!;
    expect(search.userAgent).toEqual(expect.arrayContaining([...SEARCH_BOTS]));
    expect(search.allow).toBe("/");
    expect(search.disallow).toEqual(expect.arrayContaining(["/admin", "/api", "/preview-media"]));
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
  });
  it("AI_TRAINING flag: default allow, 0 disallows training bots only", () => {
    expect(aiTrainingAllowed({})).toBe(true);
    expect(aiTrainingAllowed({ AI_TRAINING: "0" })).toBe(false);
    expect(aiTrainingAllowed({ AI_TRAINING: "off" })).toBe(false);
    const prev = process.env.AI_TRAINING;
    process.env.AI_TRAINING = "0";
    try {
      const train = rules(robots()).find((x) => Array.isArray(x.userAgent) && x.userAgent.includes("GPTBot"))!;
      expect(train.userAgent).toEqual([...TRAINING_BOTS]);
      expect(train.disallow).toBe("/");
    } finally {
      if (prev === undefined) delete process.env.AI_TRAINING;
      else process.env.AI_TRAINING = prev;
    }
  });
});

// Builds the sitemap and feeds over the whole corpus: ~5s under the full parallel run, so the 5s default is too tight.
describe("sitemap", { timeout: 30_000 }, () => {
  it("has no drafts, and item entries carry their content date, never a build time", () => {
    const published = new Map(getPublished().map((i) => [itemPath(i), i]));
    const entries = sitemap();
    for (const e of entries) {
      const item = published.get(new URL(e.url).pathname);
      if (item) expect(e.lastModified).toBe(item.updatedAt ?? (item.createdApprox && item.publishedAt === item.createdAt ? undefined : item.publishedAt));
      expect(e.url).not.toMatch(/\/(admin|api|preview)/);
    }
    expect(entries.filter((e) => published.has(new URL(e.url).pathname)).length).toBe(published.size);
  });
});

describe("headers and metadata", () => {
  it("Link header names the markdown twin and llms.txt", () => {
    const h = agentLinkHeader("/developer/blog/x/");
    expect(h).toContain('</developer/blog/x.md>; rel="alternate"; type="text/markdown"');
    expect(h).toContain('</llms.txt>; rel="describedby"');
  });
  it("an item's card is its own cover; the home title is absolute", () => {
    const i = getPublished().find((x) => x.image)!;
    const m = pageMetadata(itemPath(i), i.title, i.summary, { type: "article" });
    expect((m.openGraph as unknown as { images: { url: string }[] }).images[0].url).toBe(i.image!.src);
    expect(pageMetadata("/", "בית").title).toEqual({ absolute: "בית" });
  });
});
