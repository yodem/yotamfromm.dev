// r8 B1: G1 (one nav row, drawer below 64rem), D7 (בלוג + redirects), G5 (terms, no copy blocking).
import fs from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MenuPanel from "@/components/MenuPanel";
import nextConfig from "../../next.config";

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8");
const he = JSON.parse(read("messages", "he.json"));

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? walk(f) : /\.(tsx?|jsx?)$/.test(e.name) ? [f] : [];
  });
}

describe("G1: one row, full width, a drawer on phones", () => {
  it("the header holds one <nav> (the mode switch is a group, not a landmark)", () => {
    expect(read("src", "components", "ModeToggle.tsx")).not.toMatch(/<nav\b/);
    expect(read("src", "components", "SectionNav.tsx").match(/<nav\b/g)).toHaveLength(1);
  });
  it("the header box has no max-width and exposes --header-h", () => {
    const css = read("src", "styles", "shell.css");
    const block = css.match(/\.header-inner \{[^}]*\}/)![0];
    expect(block).not.toMatch(/max-inline-size|max-width|margin-inline/);
    expect(block).toContain("inline-size: 100%");
    expect(css).toMatch(/:root \{ --header-h:/);
    expect(read("src", "components", "Header.tsx")).not.toContain('"container header-inner"');
  });
  it("the menu button and panel render server-side; the button shows and a noscript rule keeps the panel reachable", () => {
    const html = renderToStaticMarkup(h(MenuPanel, { label: "תפריט", close: "סגירה", children: h("a", { href: "/x/" }, "x") }));
    expect(html).toMatch(/<button[^>]*class="menu-button"/);
    expect(html).not.toMatch(/<button[^>]*class="menu-button"[^>]*hidden/);
    expect(html).toContain("<noscript>");
    expect(html).toMatch(/<div class="menu-panel" id="[^"]+">/);
    expect(html).not.toContain("data-collapsed");
    expect(html).not.toContain("menu-overlay");
  });
});

describe("D7: בלוג, never כתיבה, and the old route redirects", () => {
  it("no message value is exactly כתיבה, and the nav says בלוג", () => {
    expect(JSON.stringify(he)).not.toContain('"כתיבה"');
    expect(he.nav.blog).toBe("בלוג");
    expect(he.writing.title).toBe("בלוג");
    expect(he.cv.linkLabels.writing).toBe("בלוג");
  });
  it("the developer nav links to /developer/blog/", () => {
    // the nav is data now (G2): the links live in content/nav.json, not in Header.tsx
    const nav = read("content", "nav.json");
    expect(nav).toContain('"/developer/blog/"');
    expect(nav).not.toContain("/developer/writing");
    expect(read("src", "components", "Header.tsx")).not.toContain("/developer/writing");
  });
  it("redirects() sends /developer/writing and /developer/writing/:slug permanently to the blog", async () => {
    const rules = (await nextConfig.redirects!()) as Array<{ source: string; destination: string; permanent: boolean }>;
    expect(rules).toContainEqual({ source: "/developer/writing", destination: "/developer/blog/", permanent: true });
    expect(rules).toContainEqual({ source: "/developer/writing/:slug", destination: "/developer/blog/:slug/", permanent: true });
    expect(rules.some((r) => r.source === "/between")).toBe(true);
  });
});

describe("G5: terms section and footer link, no copy blocking", () => {
  it("the footer links to the terms and the privacy page has the section", () => {
    expect(he.footer.terms).toBe("תנאי שימוש");
    expect(read("src", "components", "Footer.tsx")).toContain('href="/privacy/#terms"');
    expect(read("src", "app", "(home)", "privacy", "page.tsx")).toContain('id="terms"');
  });
  it("no source file or stylesheet blocks copy, contextmenu or selectstart, or the selection", () => {
    const files = walk(path.join(root, "src"));
    const bad = files.filter((f) =>
      /(copy|contextmenu|selectstart|cut)["'`][\s\S]{0,200}preventDefault|on(Copy|ContextMenu|SelectStart)\s*=/.test(fs.readFileSync(f, "utf8")),
    );
    expect(bad).toEqual([]);
    const css = fs.readdirSync(path.join(root, "src", "styles")).map((f) => read("src", "styles", f)).join("\n");
    expect(css).not.toMatch(/user-select:\s*none/);
  });
});
