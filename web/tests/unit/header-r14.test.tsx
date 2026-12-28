// r14 (reader): a home link in every mode's menu (not on the home page), "יחד" and "פילוסוף" stay Hebrew on the English
// developer pages (lang="he"), and "/" is the current item only on "/" itself.
import fs from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

async function resolve(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolve));
  if (!isValidElement(node)) return node;
  const { type, props } = node as { type: unknown; props: { children?: ReactNode } };
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") return resolve(await (type as (p: unknown) => Promise<ReactNode>)(props));
  if (props.children === undefined) return node;
  const children = await resolve(props.children);
  return Array.isArray(children) ? cloneElement(node, undefined, ...children) : cloneElement(node, undefined, children);
}
const render = async (el: ReactNode) => renderToStaticMarkup(<>{await resolve(el)}</>);

const load = (l: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", `${l}.json`), "utf8"));
const catalogues: Record<string, unknown> = { he: load("he"), en: load("en") };
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const get = (root: unknown, p: string) => p.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), root);
    return (key: string) => {
      const v = get(catalogues[locale], `${namespace}.${key}`) ?? get(catalogues.he, `${namespace}.${key}`);
      return typeof v === "string" ? v : key;
    };
  },
}));

import Header, { navItems, type HeaderMode } from "@/components/Header";
import { currentHref } from "@/components/SectionNav";

const MODES_ALL: HeaderMode[] = ["home", "developer", "together", "philosopher"];

describe("every mode's menu starts with a home link (not on the home page)", () => {
  it("developer: Home, in English", async () => {
    expect((await navItems("developer"))[0]).toEqual({ href: "/", label: "Home" });
  });
  it("philosopher and together: דף הבית", async () => {
    expect((await navItems("philosopher"))[0]).toEqual({ href: "/", label: "דף הבית" });
    expect((await navItems("together"))[0]).toEqual({ href: "/", label: "דף הבית" });
  });
  it("the home page has no / item", async () => {
    expect((await navItems("home")).some((i) => i.href === "/")).toBe(false);
  });
  it("no list is longer than 7, and the developer list keeps contact", async () => {
    for (const m of MODES_ALL) expect((await navItems(m)).length, m).toBeLessThanOrEqual(7);
    const dev = (await navItems("developer")).map((i) => i.href);
    expect(dev).toContain("/about/");
    expect(dev.some((h) => h.startsWith("/contact/"))).toBe(true);
  });
});

describe("you-are-here never lands on / for another page", () => {
  it("/ is current only on /", async () => {
    const items = await navItems("developer");
    expect(currentHref("/developer/blog/x/", items)).toBe("/developer/blog/");
    expect(currentHref("/developer/", items)).toBe("/developer/");
    expect(currentHref("/about/", items)).toBe("/about/");
    expect(currentHref("/privacy/", items)).toBeUndefined();
    expect(currentHref("/", items)).toBe("/");
  });
});

describe("the mode names stay Hebrew on the English pages", () => {
  it("the developer header toggle reads Developer, יחד, פילוסוף with lang=he on the Hebrew two", async () => {
    const html = await render(<Header mode="developer" />);
    const names = [...html.matchAll(/<span class="mode-name"([^>]*)>([^<]*)<\/span>/g)].map((m) => [m[2], m[1]]);
    expect(names.map((n) => n[0])).toEqual(["Developer", "יחד", "פילוסוף"]);
    expect(names[0][1]).not.toContain("lang=");
    expect(names[1][1]).toContain('lang="he"');
    expect(names[1][1]).toContain('dir="rtl"');
    expect(names[2][1]).toContain('lang="he"');
  });
  it("the Hebrew pages need no lang on the names", async () => {
    const html = await render(<Header mode="philosopher" />);
    expect(html).not.toMatch(/<span class="mode-name"[^>]*lang=/);
  });
});
