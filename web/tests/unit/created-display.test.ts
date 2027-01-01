// What a reader sees: lists and openers show the creation day; an estimated date is month and year everywhere; a
// project page shows when it was created and when it was updated; other item pages keep the publication date.
import fs from "node:fs";
import path from "node:path";
import { cloneElement, createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DevReadPage from "@/components/developer/read/DevReadPage";
import ItemList from "@/components/ItemList";
import ItemPage from "@/components/ItemPage";
import Reader from "@/components/philosopher/Reader";
import SceneLead from "@/components/scene/SceneLead";
import TogetherPost from "@/components/together/TogetherPost";
import { itemCard } from "@/components/ui/Card";
import ItemRow from "@/components/ui/ItemRow";
import { publishedExact, publishedReader, readerDate } from "@/lib/created";
import type { Item } from "@/lib/schema";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", `${locale}.json`), "utf8"));
    const pick = (o: unknown, key: string) => key.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], o);
    const t = (key: string) => String(pick(pick(all, namespace), key) ?? key);
    t.has = (key: string) => typeof pick(pick(all, namespace), key) === "string";
    return t;
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/" }));
vi.mock("@/components/engagement/ViewCount", () => ({ default: () => null }));
vi.mock("@/components/slots/CommentsSlot", () => ({ default: () => null }));
vi.mock("@/components/slots/SubscribeSlot", () => ({ default: () => null }));
vi.mock("@/components/guide/ArticleEndHint", () => ({ default: () => null }));

/** Renders a server tree: async components are awaited first (react-dom/server cannot). */
async function resolve(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolve));
  if (!isValidElement(node)) return node;
  const { type, props } = node as { type: unknown; props: { children?: ReactNode } };
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") {
    return resolve(await (type as (p: unknown) => Promise<ReactNode>)(props));
  }
  if (props.children === undefined) return node;
  const children = await resolve(props.children);
  return Array.isArray(children) ? cloneElement(node, {}, ...children) : cloneElement(node, {}, children);
}
const render = async (el: ReactNode) => renderToStaticMarkup((await resolve(el)) as never);
const times = (html: string) => [...html.matchAll(/<time dateTime="([^"]+)"/g)].map((m) => m[1]);

const item = (over: Partial<Item> = {}): Item =>
  ({
    mode: "developer", type: "post", slug: "x", title: "T", summary: "S", category: "ai-workflow", tags: [], lang: "en",
    status: "published", publishedAt: "2026-10-22", createdAt: "2026-03-06", updatedAt: "2026-11-04", comments: false,
    sample: false, body: "Body.",
    ...over,
  }) as Item;
const estimated = (over: Partial<Item> = {}) =>
  item({ createdAt: "2025-09-30", publishedAt: "2025-09-30", createdApprox: true, updatedAt: undefined, ...over });

describe("readerDate", () => {
  it("a known date in full, an estimate as month and year", () => {
    expect(readerDate("2025-09-30", false, "en")).toEqual({ dateTime: "2025-09-30", text: "September 30, 2025" });
    expect(readerDate("2025-09-30", true, "en")).toEqual({ dateTime: "2025-09", text: "September 2025" });
    expect(readerDate("2025-09-30", true, "he")).toEqual({ dateTime: "2025-09", text: "ספטמבר 2025" });
  });
});

describe("lists and openers", () => {
  const surfaces: [string, (i: Item) => ReactNode][] = [
    ["ItemList", (i) => createElement(ItemList as never, { items: [i], locale: "en" })],
    ["ItemRow", (i) => createElement(ItemRow as never, { item: i, locale: "en" })],
    ["SceneLead", (i) => createElement(SceneLead as never, { item: i, mode: "developer", cta: "Read" })],
  ];

  it.each(surfaces)("%s shows the creation date, month and year when estimated", async (_name, make) => {
    expect(times(await render(make(item())))).toEqual(["2026-03-06"]);
    expect(times(await render(make(item({ type: "project" }))))).toEqual(["2026-03-06"]);
    const html = await render(make(estimated()));
    expect(times(html)).toEqual(["2025-09"]);
    expect(html).toContain(">September 2025</time>");
  });

  it("a card takes the creation date and the estimate mark, projects too", () => {
    expect(itemCard(item(), "developer", "Post")).toMatchObject({ date: "2026-03-06" });
    expect(itemCard(item({ type: "project" }), "developer", "Project").date).toBe("2026-03-06");
    expect(itemCard(estimated(), "developer", "Post")).toMatchObject({ date: "2025-09-30", approx: true });
  });
});

describe("item pages", () => {
  const pages: [string, unknown, Partial<Item>][] = [
    ["ItemPage", ItemPage, {}],
    ["DevReadPage", DevReadPage, {}],
    ["Reader", Reader, { mode: "philosopher", lang: "he", category: "philosophy" }],
    ["TogetherPost", TogetherPost, { mode: "together", lang: "he", category: "judaism-and-technology" }],
  ];
  const head = async (page: unknown, i: Item) => {
    const html = await render(createElement(page as never, { item: i }));
    // the page's own dates: next to read and other lists come after the body
    return html.slice(0, html.search(/id="next-h"|id="bt-next-h"|$/));
  };

  it.each(pages)("%s: a post keeps its publication date; an estimate is month and year", async (_name, page, over) => {
    expect(new Set(times(await head(page, item(over))))).toEqual(new Set(["2026-10-22"]));
    const html = await head(page, estimated(over));
    expect(new Set(times(html))).toEqual(new Set(["2025-09"]));
    expect(html).not.toContain("2025-09-30</time>");
    expect(html).not.toMatch(/>(30 בספטמבר|September 30)/);
  });

  it.each(pages)("%s: an estimated creation date leaves a different publication day exact", async (_name, page, over) => {
    const html = await head(page, estimated({ ...over, publishedAt: "2026-10-22" }));
    expect(new Set(times(html))).toEqual(new Set(["2026-10-22"]));
  });

  it.each(pages.slice(0, 2))("%s: a project shows both its creation date and its last update", async (_name, page) => {
    const html = await head(page, item({ type: "project" }));
    expect(new Set(times(html))).toEqual(new Set(["2026-03-06", "2026-11-04"]));
    expect(html).toContain("Created");
    expect(html).toContain("Updated");
  });
});

describe("an estimate with no createdAt", () => {
  it("is an estimate everywhere: the publication day is the creation day", () => {
    const i = { publishedAt: "2026-03-14", createdApprox: true };
    expect(publishedReader(i).dateTime).toBe("2026-03");
    expect(publishedExact(i)).toBeUndefined();
  });
});
