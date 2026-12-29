// r8 B3 (D1-D3, D5, D7, D8): the developer UI. Hidden items never reach a list, the project list is a plain list of
// title cards with an outcome badge, the hero holds exactly one contact button, and nothing on the developer
// side is a full-width contact strip or a file tree.
import fs from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

/** Renders a server tree: async components are awaited (react-dom/server cannot), the rest render as usual. */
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

const he = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8"));
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ namespace }: { namespace: string }) => {
    const ns = namespace.split(".").reduce((o: Record<string, unknown>, k) => (o?.[k] ?? {}) as Record<string, unknown>, he);
    const t = (key: string) => {
      const v = key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), ns);
      return typeof v === "string" ? v : key;
    };
    return t;
  },
}));

vi.mock("@/components/Employer", () => ({ default: () => <p className="employer"><a href="https://example.org">employer</a></p> }));

import matter from "gray-matter";
import os from "node:os";
import { isHidden, outcomeOf, projects as shownProjects, visible } from "@/components/developer/data";
import { SEATS } from "@/components/scene/seats";
import type { Item } from "@/lib/schema";

const item = (slug: string, extra: Record<string, unknown> = {}) =>
  ({ mode: "developer", type: "project", slug, title: slug, summary: `שורה על ${slug}`, publishedAt: "2026-10-01", status: "published", tags: [], category: "x", sample: false, body: "", ...extra }) as unknown as Item;

describe("D5: hidden items", () => {
  it("visible() drops every hidden item and keeps published and draft ones", () => {
    const all = [item("a"), item("b", { status: "hidden" }), item("c", { status: "draft" }), item("d", { hidden: true })];
    expect(all.map((i) => isHidden(i))).toEqual([false, true, false, true]);
    expect(visible(all).map((i) => i.slug)).toEqual(["a", "c"]);
  });

  it("no developer page lists a slug of its own: the hidden set is data (front matter), not code", () => {
    const dir = path.join(process.cwd(), "src");
    const files = [
      ...fs.readdirSync(path.join(dir, "components", "developer")).map((f) => path.join(dir, "components", "developer", f)),
      path.join(dir, "app", "(developer)", "developer", "page.tsx"),
    ].filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of files) {
      const src = fs.readFileSync(f, "utf8");
      for (const slug of ["trove-reader-benchmark", "hebrew-linguistics-data", "hebrew-book-producer"]) expect(src, `${path.basename(f)} ${slug}`).not.toContain(slug);
    }
  });
});

describe("D5 and D2 on real front matter (the schema drops unknown keys; data.ts reads them from the file)", () => {
  it("a project with `hidden: true` in its file is not in projects(), though the loader returns it", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dev-hidden-"));
    fs.mkdirSync(path.join(dir, "items", "developer"), { recursive: true });
    const fm = (extra: string) => `---\nmode: developer\ntype: project\ntitle: t\nsummary: s\ncategory: tools\ntags: []\nlang: he\nstatus: published\npublishedAt: "2026-10-01"\n${extra}---\nbody\n`;
    fs.writeFileSync(path.join(dir, "items", "developer", "zz-shown.md"), fm("outcome: paused\n"));
    fs.writeFileSync(path.join(dir, "items", "developer", "zz-hidden.md"), fm("hidden: true\n"));
    const before = process.env.CONTENT_DIR;
    process.env.CONTENT_DIR = dir;
    try {
      const slugs = shownProjects().map((p) => p.slug);
      expect(slugs).toEqual(["zz-shown"]);
      expect(outcomeOf(shownProjects()[0])).toBe("paused");
    } finally {
      if (before === undefined) delete process.env.CONTENT_DIR;
      else process.env.CONTENT_DIR = before;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("every real project's outcome comes through to outcomeOf(): the badge count equals the files that have an outcome", async () => {
    const dir = path.join(process.cwd(), "content", "items", "developer");
    const shown = shownProjects();
    expect(shown.length).toBeGreaterThan(3);
    const expected = shown.filter((p) => matter(fs.readFileSync(path.join(dir, `${p.slug}.md`), "utf8")).data.outcome).length;
    expect(expected).toBeGreaterThan(0);
    expect(shown.filter((p) => outcomeOf(p)).length).toBe(expected);
    const { default: ProjectList } = await import("@/components/developer/ProjectList");
    const html = await render(<ProjectList label="x" items={shown} />);
    expect(html.match(/class="proj-badge"/g) ?? []).toHaveLength(expected);
  });
});

describe("D2: the project list", () => {
  it("outcomeOf accepts the four outcomes and nothing else", () => {
    expect(outcomeOf({ outcome: "shipped" })).toBe("shipped");
    expect(outcomeOf({ outcome: "failed" })).toBe("failed");
    expect(outcomeOf({ outcome: "great" })).toBeUndefined();
    expect(outcomeOf({})).toBeUndefined();
  });

  it("renders the title, one line and a badge per project; a project without an outcome has no badge; no tree, no tabs", async () => {
    const { default: ProjectList } = await import("@/components/developer/ProjectList");
    const html = await render(<ProjectList label="הפרויקטים" items={[item("alpha", { outcome: "shipped" }), item("beta", { outcome: "failed" }), item("gamma", { outcome: "paused" }), item("delta")]} />);
    expect(html.match(/class="proj-item"/g)).toHaveLength(4);
    for (const s of ["alpha", "beta", "gamma", "delta"]) expect(html).toMatch(new RegExp(`class="proj-name"[^>]*>${s}<`)); // r14 (reader): the title, not slug.md
    expect(html).not.toMatch(/\.md\b/);
    expect(html).toContain('data-outcome="shipped"');
    expect(html).toContain(he.developer.ui.outcome.failed);
    expect(html.match(/class="proj-badge"/g)).toHaveLength(3);
    expect(html).toMatch(/href="\/developer\/projects\/alpha\/?"/);
    expect(html).not.toMatch(/role="tab"|<details|wb-/);
  });
});

describe("r14 (reader): project cards show a title and a cover, no file names", () => {
  it("shows p.title (not the slug) in .proj-name, a cover slot only when the item has a cover, and never .md", async () => {
    const { default: ProjectList } = await import("@/components/developer/ProjectList");
    const withCover = item("has-cover", { title: "Orchestration", image: { src: "has-cover.webp", alt: "x", prompt: "p", provider: "t" } });
    const bare = item("no-cover", { title: "Plain one", outcome: "shipped" });
    const html = await render(<ProjectList label="x" items={[withCover, bare]} />);
    expect(html).not.toMatch(/\.md\b/);
    expect(html).toMatch(/class="proj-name"[^>]*>Orchestration</);
    expect(html).toMatch(/class="proj-name"[^>]*>Plain one</);
    expect(html).not.toContain(">has-cover<");
    const [a, b] = html.split('<li class="proj-item">').slice(1);
    expect(a).toContain("proj-cover");
    expect(a).toContain('data-slot="image"');
    expect(b).not.toContain("proj-cover");
    expect(b).toContain("proj-badge");
  });
});

describe("D1/D3: the hero", () => {
  it("is the developer's seat at the desk with the home's description, with exactly one contact button to /contact?mode=developer", async () => {
    const { default: DevHero } = await import("@/components/developer/DevHero");
    const html = await render(<DevHero />);
    expect(html).toContain('data-seat="developer"');
    expect(html).toContain(SEATS.developer.src);
    expect(html).toContain(he.home.explain.developer);
    expect(html.match(/href="\/contact\/?\?mode=developer"/g)).toHaveLength(1);
    expect(html).toContain(he.developer.hero.contact);
    expect(html.match(/href="[^"]*\/contact/g)).toHaveLength(1); // no other call to action in the hero
    expect(html).toMatch(/<h1 [^>]*id="dev-hero-title"/);
  });

  it("the contact button is capped far below a full-width strip (R-AP-29: <= 360px, on one line)", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src", "components", "developer", "developer-ui.css"), "utf8");
    const rule = css.match(/\.dev-hero-contact\s*\{([^}]*)\}/)?.[1] ?? "";
    // 40rem * 0.5 = 20rem = 320px, as wide as its short text. (A share of its row wrapped the text: the row shrank to it.)
    expect(rule).toMatch(/max-inline-size:\s*calc\(var\(--measure\)\s*\*\s*0\.5\)/);
    expect(rule).toMatch(/white-space:\s*nowrap/);
    expect(rule).not.toMatch(/inline-size:\s*100%/);
  });

  it("the project page and the developer home carry no contact strip (D3)", () => {
    const strip = /רוצים לדבר על זה|contact-line|dev-contact/;
    for (const f of [path.join("src", "components", "developer", "ProjectPage.tsx"), path.join("src", "app", "(developer)", "developer", "page.tsx")]) {
      expect(fs.readFileSync(path.join(process.cwd(), f), "utf8"), f).not.toMatch(strip);
    }
  });
});

describe("D7/D8: the blog route and layout", () => {
  it("the route is /developer/blog; /developer/writing has no page left", () => {
    const base = path.join(process.cwd(), "src", "app", "(developer)", "developer");
    expect(fs.existsSync(path.join(base, "blog", "page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(base, "blog", "[slug]", "page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(base, "writing"))).toBe(false);
  });

  it("the post page is wider and larger: body measure above the default, a bigger body size, a 16:9 cover", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src", "components", "developer", "developer-ui.css"), "utf8");
    expect(css).toMatch(/\.dev-read\.dev-post \.item-body[^{]*\{[^}]*max-inline-size:\s*calc\(var\(--measure\) \+ 3 \* var\(--sp-7\)\)/);
    expect(css).toMatch(/font-size:\s*var\(--step-long\)/);
    expect(css).toMatch(/\.dev-post \.item > \.image-slot\s*\{[^}]*aspect-ratio:\s*var\(--image-ratio\)/);
    expect(fs.readFileSync(path.join(process.cwd(), "src", "app", "(developer)", "developer", "blog", "[slug]", "page.tsx"), "utf8")).toContain("dev-post");
  });
});
