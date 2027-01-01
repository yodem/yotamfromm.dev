// R2 (cards) and R6 (only the newest three per section on each mode home), round 3.
// 1. the pure section rule (fixtures with more than three items per section, the lead left out on the philosopher home);
// 2. one card's markup: cover, title link, type, date, summary, the views counter and the mode's look;
// 3. the three mode homes and the indexes, rendered from the real content in the local draft preview
//    (PREVIEW_DRAFTS=1; every committed item is a draft, so without it the pages would be empty and the counts vacuous).
// ViewCount renders nothing on the server (it loads the number in the browser), so it is replaced by a marker that
// names the item it counts; the visible "N צפיות" is covered in the browser by tests/e2e/analytics-views.spec.ts.
import fs from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const he = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8"));

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ namespace }: { namespace: string }) => {
    const ns = namespace.split(".").reduce((o: Record<string, unknown>, k) => (o?.[k] ?? {}) as Record<string, unknown>, he);
    const get = (key: string) => key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), ns);
    const t = (key: string, vals?: Record<string, unknown>) => {
      const v = get(key);
      if (typeof v !== "string") return key;
      return v.replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? `{${k}}`));
    };
    t.has = (key: string) => typeof get(key) === "string";
    return t;
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/" }));
vi.mock("@/components/engagement/ViewCount", () => {
  const ViewCount = ({ mode, slug }: { mode: string; slug: string }) => <span className="view-count-test" data-views-of={`${mode}/${slug}`} />;
  return { default: ViewCount, ViewCount };
});
vi.mock("@/components/slots/SubscribeSlot", () => ({ default: () => null }));

import Card, { cardSummary, itemCard } from "@/components/ui/Card";
import { HOME_LIMIT, developerSections, latest, newestFirst, philosopherSections, togetherSections } from "@/components/ui/ItemGridSections";
import { developerProjects, developerWriting, modeReading, philosopherArticles, philosopherPosts, seriesOf, togetherPosts } from "@/lib/content";
import type { Item } from "@/lib/schema";

/** Renders a server tree: async components are awaited (react-dom/server cannot), the rest render as usual. */
async function resolve(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolve));
  if (!isValidElement(node)) return node;
  const { type, props } = node as { type: unknown; props: { children?: ReactNode } };
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") {
    return resolve(await (type as (p: unknown) => Promise<ReactNode>)(props));
  }
  // elements passed in other props (the opener's `extra` and `lead`) are resolved like children
  const slots = Object.fromEntries(
    await Promise.all(Object.entries(props).filter(([k, v]) => k !== "children" && isValidElement(v)).map(async ([k, v]) => [k, await resolve(v as ReactNode)] as const)),
  );
  if (props.children === undefined) return Object.keys(slots).length ? cloneElement(node, slots) : node;
  const children = await resolve(props.children);
  return Array.isArray(children) ? cloneElement(node, slots, ...children) : cloneElement(node, slots, children);
}
const render = async (el: ReactNode) => renderToStaticMarkup(<>{await resolve(el)}</>);
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
/** The HTML of one <section> (by the id of its heading), up to the next section. */
const sectionOf = (html: string, headingId: string) => {
  const at = html.indexOf(`id="${headingId}"`);
  expect(at, headingId).toBeGreaterThan(-1);
  const rest = html.slice(at);
  const end = rest.search(/<section|<div class="cards-section/);
  return end > 0 ? rest.slice(0, end) : rest;
};
/** The HTML of the page's opener (SceneHead), up to the first section after it. */
const openerOf = (html: string) => {
  expect(count(html, /<section class="scene/g)).toBe(1);
  return html.slice(html.indexOf('<section class="scene')).split("</section>")[0];
};
/** next/link drops the trailing slash outside a Next build (the site sets trailingSlash), so accept both. */
const linksTo = (html: string, to: string) => new RegExp(`href="${to.replace(/\/$/, "")}/?"`).test(html);
const cards = (html: string) => count(html, /<article class="card"/g);

const fx = (slug: string, publishedAt: string): { slug: string; publishedAt: string } => ({ slug, publishedAt });

describe("R6 section rule (pure)", () => {
  const five = [fx("a", "2026-01-01"), fx("b", "2026-03-01"), fx("c", "2026-02-01"), fx("d", "2026-05-01"), fx("e", "2026-04-01")];

  it("takes the three newest, newest first, and keeps ties in content order", () => {
    expect(HOME_LIMIT).toBe(3);
    expect(latest(five).map((i) => i.slug)).toEqual(["d", "e", "b"]);
    expect(newestFirst([fx("x", "2026-01-01"), fx("y", "2026-01-01")]).map((i) => i.slug)).toEqual(["x", "y"]);
    expect(latest(five.slice(0, 2))).toHaveLength(2);
  });

  it("developer and together: three per section, the total is the whole index", () => {
    const d = developerSections({ projects: five, writing: five.slice(0, 1) });
    expect(d.projects.shown).toHaveLength(3);
    expect(d.projects.total).toBe(5);
    expect(d.writing.shown).toHaveLength(1);
    const t = togetherSections({ posts: five, series: ["s1", "s2", "s3", "s4"] });
    expect(t.posts.shown.map((i) => i.slug)).toEqual(["d", "e", "b"]);
    expect(t.series).toEqual({ shown: ["s1", "s2", "s3"], total: 4 });
    expect(togetherSections({ posts: five, series: [] }, { slug: "d" }).posts.shown.map((i) => i.slug)).toEqual(["e", "b", "c"]); // the opener's lead
  });

  it("philosopher: the masthead's lead is left out before taking three", () => {
    const p = philosopherSections({ posts: five, articles: [fx("d", "2026-05-01"), fx("z", "2026-01-01")], series: ["s1"] }, { slug: "d" });
    expect(p.posts.shown.map((i) => i.slug)).toEqual(["e", "b", "c"]);
    expect(p.articles.shown.map((i) => i.slug)).toEqual(["z"]);
    expect(p.series.shown).toEqual(["s1"]);
  });
});

describe("R2 card", () => {
  const item = {
    mode: "together",
    slug: "two-texts",
    type: "post",
    title: "שני טקסטים",
    summary: "שורה אחת על הרשומה.",
    publishedAt: "2026-10-01",
    status: "draft",
    sample: false,
    tags: [],
    category: "x",
    image: { src: "/media/two-texts/cover.webp", alt: "שני דפים פתוחים", prompt: "p", provider: "placeholder" },
  } as unknown as Item;

  it("shows the cover, the title link, type, date, summary and the views counter", async () => {
    const html = await render(<Card {...itemCard(item, "together", "רשומה")} />);
    expect(html).toMatch(/^<article class="card" data-look="together">/);
    expect(html).toContain('data-slot="image"'); // the cover (or its reserved placeholder when the file is missing)
    expect(html).toMatch(/<div class="card-cover" aria-hidden="true">/);
    expect(html).toMatch(/<h3 class="card-title"><a [^>]*href="\/together\/posts\/two-texts\/?"[^>]*>שני טקסטים<\/a><\/h3>/);
    expect(html).toContain('<span class="card-type">רשומה</span>');
    expect(html).toContain('<time dateTime="2026-10-01">');
    expect(html).toContain("שורה אחת על הרשומה.");
    expect(html).toContain('data-views-of="together/two-texts"');
    expect(html).toContain('data-draft="true"');
    expect(count(html, /<a /g)).toBe(1); // one link per card
    expect(html).not.toContain("card-tab"); // r6 G22: the together look has no .md file tab
  });

  it("shows the creation date, and an estimated one as month and year", async () => {
    const dated = await render(<Card {...itemCard({ ...item, createdAt: "2026-03-06" }, "together", "רשומה")} />);
    expect(dated).toContain('<time dateTime="2026-03-06">');
    const estimate = await render(<Card {...itemCard({ ...item, createdAt: "2025-09-30", createdApprox: true }, "together", "רשומה")} />);
    expect(estimate).toContain('<time dateTime="2025-09">ספטמבר 2025</time>');
  });

  it("without a summary, the card shows the item's own opening text (an article: its abstract)", async () => {
    const bare = { ...item, summary: "", body: "שְׁנֵי טקסטים \\-\nהפסקה הראשונה של **הרשומה** עצמה.[^1]\n\nעוד." } as Item;
    const html = await render(<Card {...itemCard(bare, "together", "רשומה")} />);
    expect(html).toContain('<p class="card-summary">הפסקה הראשונה של הרשומה עצמה.</p>');
    expect(cardSummary({ ...bare, type: "article", abstract: "תקציר המאמר." })).toBe("תקציר המאמר.");
    expect(cardSummary({ ...bare, body: "" })).toBeUndefined();
  });

  it("r14 (reader): no card has a .md file tab: itemCard sets no tab for the developer and together looks", async () => {
    for (const look of ["developer", "together"] as const) {
      expect(itemCard({ ...item, mode: "developer" } as Item, look, "x").tab, look).toBeUndefined();
      const html = await render(<Card {...itemCard({ ...item, mode: "developer" } as Item, look, "x")} />);
      expect(html, look).not.toContain("card-tab");
      expect(html, look).not.toMatch(/\.md\b/);
    }
  });

  it("philosopher cards have no file tab; a project card shows its date like every other card (R2)", async () => {
    const ph = await render(<Card {...itemCard({ ...item, mode: "philosopher" } as Item, "philosopher", "רשומה")} />);
    expect(ph).toContain('data-look="philosopher"');
    expect(ph).not.toContain("card-tab");
    const pr = await render(<Card {...itemCard({ ...item, mode: "developer", type: "project" } as Item, "developer", "פרויקט")} />);
    expect(pr).toContain(`<time dateTime="${item.publishedAt}"`);
    expect(pr).toContain('data-views-of="developer/two-texts"');
  });
});

describe("R6 mode homes and R2 indexes (real content, local draft preview)", () => {
  const before = process.env.PREVIEW_DRAFTS;
  beforeAll(() => {
    process.env.PREVIEW_DRAFTS = "1";
  });
  afterAll(() => {
    if (before === undefined) delete process.env.PREVIEW_DRAFTS;
    else process.env.PREVIEW_DRAFTS = before;
  });
  const want = (n: number) => Math.min(HOME_LIMIT, n);

  it("developer home: hero with one contact button, the project list, how-I-work, then three writing cards", async () => {
    const { default: DeveloperHome } = await import("@/app/(developer)/developer/page");
    const { projects: shownProjects, posts: shownPosts } = await import("@/components/developer/data");
    const projects = shownProjects();
    const writing = shownPosts();
    expect(projects.length).toBeGreaterThan(HOME_LIMIT);
    expect(writing.length).toBeGreaterThan(HOME_LIMIT); // the content has more, so the cap is really tested
    const [lead, ...rest] = newestFirst(writing);
    const html = await render(<DeveloperHome />);
    // r8 D2: no explorer and no tabs; the projects are a plain list of title cards, one click each
    expect(html).not.toMatch(/role="tab"|wb-explorer|wb-tabstrip/);
    const pr = sectionOf(html, "projects-h");
    expect(count(pr, /class="proj-item"/g)).toBe(projects.length);
    for (const p of projects) expect(pr, p.slug).toContain(p.title);
    expect(linksTo(pr, "/developer/projects/"), "/developer/projects/").toBe(true);
    // r8 D1/D3: the hero (home's developer figure + description) holds the one contact button
    expect(html).toMatch(/<section class="scene dev-hero" data-seat="developer" data-size="home"/);
    expect(html).toContain(he.home.explain.developer);
    expect(count(html, /href="\/contact\/?\?mode=developer"/g)).toBe(1);
    expect(html).not.toMatch(/רוצים לדבר על זה/); // no contact strip
    // r8 D6: the section and its way in
    expect(sectionOf(html, "how-h")).toContain("/developer/how-i-work");
    const w = sectionOf(html, "writing-h");
    expect(cards(w)).toBe(want(rest.length));
    expect(count(w, /data-views-of=/g)).toBe(want(rest.length));
    // the opener carries the newest post, and the cards go on from the next one
    expect(linksTo(openerOf(html), `/developer/blog/${lead.slug}/`)).toBe(true);
    expect(linksTo(w, `/developer/blog/${lead.slug}/`)).toBe(false);
    expect(linksTo(w, `/developer/blog/${rest[0].slug}/`)).toBe(true);
    expect(html).not.toContain("guide-hint-slot"); // the opener already shows the character
    expect(linksTo(w, "/developer/blog/"), "/developer/blog/").toBe(true);
    expect(w).toContain('data-look="developer"');
  });

  it("developer home order (2026-10-29): blog, then how I work with a dig-deeper button per principle, then projects by outcome, with the Sefaria link", async () => {
    const { default: DeveloperHome } = await import("@/app/(developer)/developer/page");
    const { projects: shownProjects, outcomeOf } = await import("@/components/developer/data");
    const { loadHowIWork, PRINCIPLE_DEEP_DIVE } = await import("@/components/developer/howIWork");
    const { loadHowComponents } = await import("@/components/developer/how-i-work/components");
    const html = await render(<DeveloperHome />);
    const at = (id: string) => html.indexOf(`id="${id}"`);
    expect(at("dev-hero-title")).toBeGreaterThan(-1);
    expect(at("dev-hero-title")).toBeLessThan(at("writing-h"));
    expect(at("writing-h")).toBeLessThan(at("how-h"));
    expect(at("how-h")).toBeLessThan(at("projects-h"));
    // every principle with a target has one button to a component page that exists
    const slugs = loadHowComponents().map((c) => c.slug);
    const principles = loadHowIWork().principles;
    const how = sectionOf(html, "how-h");
    for (const p of principles) {
      const target = PRINCIPLE_DEEP_DIVE[p.id];
      expect(target, `${p.id} has a deep-dive target`).toBeTruthy();
      expect(slugs, p.id).toContain(target);
      expect(linksTo(how, `/developer/how-i-work/${target}/`), p.id).toBe(true);
    }
    expect(principles.length).toBeGreaterThan(0);
    expect(count(how, /class="btn"/g)).toBe(principles.length);
    // projects: active, shipped, paused, then did not work out; this site and the video plugin are active
    const pr = sectionOf(html, "projects-h");
    const order = ["active", "shipped", "paused", "failed"];
    const seen = [...pr.matchAll(/data-outcome="(\w+)"/g)].map((m) => order.indexOf(m[1]));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    const bySlug = (s: string) => shownProjects().find((p) => p.slug === s);
    expect(outcomeOf(bySlug("yotamfromm-dev")!)).toBe("active");
    expect(outcomeOf(bySlug("video-studio")!)).toBe("active");
    expect(pr).not.toContain("course-video-audio");
    expect(pr).toContain('href="https://github.com/Sefaria/Sefaria-Project"');
  });

  it("philosopher home: blog, articles and series, three each at most, the lead not repeated", async () => {
    const { default: PhilosopherHome } = await import("@/app/(philosopher)/philosopher/page");
    const { leadPiece } = await import("@/components/philosopher/order");
    const lead = leadPiece(modeReading("philosopher"));
    const posts = philosopherPosts().filter((i) => i.slug !== lead?.slug);
    const articles = philosopherArticles().filter((i) => i.slug !== lead?.slug);
    expect(posts.length).toBeGreaterThan(HOME_LIMIT);
    const html = await render(<PhilosopherHome />);
    const p = sectionOf(html, "ph-posts-h");
    expect(cards(p)).toBe(want(posts.length));
    expect(linksTo(p, "/philosopher/blog/"), "/philosopher/blog/").toBe(true);
    expect(p).not.toContain(`/${lead!.slug}`);
    expect(openerOf(html)).toContain(`/${lead!.slug}`);
    expect(openerOf(html)).toContain('data-seat="philosopher"');
    expect(html).not.toContain("guide-hint-slot");
    if (articles.length) {
      const a = sectionOf(html, "ph-articles-h");
      expect(cards(a)).toBe(want(articles.length));
      expect(linksTo(a, "/philosopher/articles/"), "/philosopher/articles/").toBe(true);
    }
    const series = seriesOf("philosopher");
    if (series.length) {
      const s = sectionOf(html, "ph-series-h");
      expect(cards(s)).toBe(want(series.length));
      expect(linksTo(s, "/philosopher/series/"), "/philosopher/series/").toBe(true);
    }
    expect(count(html, /data-look="philosopher"/g)).toBeGreaterThan(0);
  });

  it("together home: three posts and three series as cards, each with its index link", async () => {
    const { default: TogetherHome } = await import("@/app/(together)/together/page");
    const [lead, ...posts] = newestFirst(togetherPosts());
    expect(posts.length).toBeGreaterThan(HOME_LIMIT);
    const html = await render(<TogetherHome />);
    const p = sectionOf(html, "posts-h");
    expect(cards(p)).toBe(want(posts.length));
    expect(count(p, /data-views-of=/g)).toBe(want(posts.length));
    expect(linksTo(p, "/together/posts/"), "/together/posts/").toBe(true);
    expect(openerOf(html)).toContain('data-seat="together"');
    expect(linksTo(openerOf(html), `/together/posts/${lead.slug}/`)).toBe(true);
    expect(linksTo(p, `/together/posts/${lead.slug}/`)).toBe(false);
    expect(html).not.toContain("guide-hint-slot");
    const series = seriesOf("together");
    if (series.length) {
      const s = sectionOf(html, "series-h");
      expect(cards(s)).toBe(want(series.length));
      expect(linksTo(s, "/together/series/"), "/together/series/").toBe(true);
    }
  });

  it("every real item gets a clean one-line summary (no markdown left in it)", () => {
    const all = [...developerProjects(), ...developerWriting(), ...togetherPosts(), ...modeReading("philosopher")];
    expect(all.length).toBeGreaterThan(40);
    for (const i of all) {
      const s = cardSummary(i);
      expect(s, i.slug).toBeTruthy();
      expect(s!, i.slug).not.toMatch(/```|\]\(|<\/?[a-z]|^#|\[\^/);
      expect(s!, i.slug).not.toContain("\\"); // no markdown escapes
      if (!i.summary) expect(s!.replace(/[^\p{L}]/gu, ""), i.slug).not.toBe(i.title.replace(/[^\p{L}]/gu, "")); // not just the title again
    }
  });

  it("the indexes list everything, as cards with covers and views", async () => {
    // [page, loader, cards, view counters]: series cards carry no view count (views are per item).
    const pages: [string, () => Promise<{ default: () => Promise<ReactNode> }>, number, number][] = [
      ["/developer/blog/", () => import("@/app/(developer)/developer/blog/page"), developerWriting().length, developerWriting().length],
      ["/developer/projects/", () => import("@/app/(developer)/developer/projects/page"), developerProjects().length, developerProjects().length],
      ["/together/posts/", () => import("@/app/(together)/together/posts/page"), togetherPosts().length, togetherPosts().length],
      ["/philosopher/blog/ posts", () => import("@/app/(philosopher)/philosopher/blog/page"), philosopherPosts().length + seriesOf("philosopher").length, philosopherPosts().length],
      ["/philosopher/articles/", () => import("@/app/(philosopher)/philosopher/articles/page"), philosopherArticles().length, philosopherArticles().length],
      ["/philosopher/series/", () => import("@/app/(philosopher)/philosopher/series/page"), seriesOf("philosopher").length, 0],
      ["/together/series/", () => import("@/app/(together)/together/series/page"), seriesOf("together").length, 0],
    ];
    for (const [name, load, n, views] of pages) {
      const { default: Page } = await load();
      const html = await render(<Page />);
      expect(cards(html), name).toBe(n);
      expect(count(html, /<div class="card-cover" aria-hidden="true"><figure[^>]*data-slot="image"/g), name).toBe(n);
      expect(count(html, /data-views-of=/g), name).toBe(views);
    }
  });
});
