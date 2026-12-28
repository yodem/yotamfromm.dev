// r2 shell (S2, S3, S4, S5, S6): the collapsed mode toggle, the icon-only theme toggle, the
// footer without the epigraph and the newsletter wording. Server-rendered markup; the browser paths are in
// tests/e2e/shell.spec.ts.
import fs from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/developer/blog/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

import ModeToggle from "@/components/ModeToggle";
import ThemeToggle from "@/components/ThemeToggle";

const he = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8"));
const labels = { developer: "מפתח", together: "יחד", philosopher: "פילוסוף" };
const toggle = (pathname: string) => {
  nav.pathname = pathname;
  return renderToStaticMarkup(h(ModeToggle, { labels, group: "מצב" }));
};
const textOf = (html: string) => html.replace(/<[^>]+>/g, "").trim();

describe("ModeToggle (S2): one mode shown, the others shrunk", () => {
  it("keeps all three links, each with its full name in the DOM", () => {
    const html = toggle("/developer/blog/");
    expect(html).toMatch(/^<div class="mode-toggle" role="group" aria-label="מצב">/);
    expect(html.match(/<a /g)).toHaveLength(3);
    for (const name of Object.values(labels)) expect(html).toContain(`<span class="mode-name">${name}</span>`);
  });

  it("marks exactly the current mode and never collapses a name (r8 G1)", () => {
    const html = toggle("/philosopher/articles/");
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/<a (?=[^>]*href="\/philosopher\/articles\/")(?=[^>]*aria-current="true")/);
    expect(html).not.toContain("data-collapsed");
    expect(html).not.toContain("mode-initial");
    expect(html).toContain('data-current="philosopher"');
  });

  it("on a shared page (no current mode) there is no current mark", () => {
    const html = toggle("/about/");
    expect(html).not.toContain("aria-current");
    expect(html).not.toContain("data-current=");
  });
});

describe("ThemeToggle (S3): icon only", () => {
  const html = renderToStaticMarkup(h(ThemeToggle, { label: "ערכת נושא כהה" }));
  it("has no visible words, only the name in aria-label and the state in aria-pressed", () => {
    expect(textOf(html)).toBe("");
    expect(html).toMatch(/<button (?=[^>]*aria-label="ערכת נושא כהה")(?=[^>]*aria-pressed="false")/);
    expect(html).not.toContain("theme-label");
    expect(html.match(/<svg [^>]*aria-hidden="true"/g)).toHaveLength(2);
  });
});

describe("Footer and wording (S5, S6)", () => {
  it("the footer no longer renders the epigraph", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "components", "Footer.tsx"), "utf8");
    expect(src).not.toMatch(/Epigraph/);
  });

  it("the newsletter is 'ניוזלטר', never 'מכתב', in the UI copy", () => {
    expect(JSON.stringify(he)).not.toContain("מכתב");
    expect(he.slots.subscribe).toBe("הניוזלטר של יותם");
  });

  it("the header keeps its message keys for the new controls", () => {
    expect("searchOpen" in he.header).toBe(false);
    expect(typeof he.header.theme).toBe("string");
  });
});
