// Review Focus 3: a draft (imported paper, unapproved CV fact, unpublished post) never reaches
// RSS or the sitemap. Two layers:
//  1. A fixture content tree with drafts AND published items, so the checks are not vacuous: the published slugs
//     must appear, and no draft slug, title or body phrase may.
//  2. The real corpus: no draft item's slug or title is in the feeds or the
//     sitemap, and no CV fact text is in any of them. If a static export (web/out) exists, it is scanned too.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { getItems } from "@/lib/items";
import { FEEDS, renderFeed } from "@/lib/rss";

const allFeeds = () => FEEDS.map((f) => renderFeed(f)).join("\n");
const sitemapText = () => sitemap().map((e) => e.url).join("\n");

function write(root: string, rel: string, fm: Record<string, unknown>, body: string) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const yaml = Object.entries(fm)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join("\n");
  fs.writeFileSync(file, `---\n${yaml}\n---\n${body}\n`);
}

const item = (mode: string, type: string, status: string, title: string) => ({
  mode,
  type,
  title,
  category: "philosophy",
  lang: "he",
  status,
  publishedAt: "2025-05-01",
});

describe("draft leak: fixture corpus", () => {
  let root = "";
  const DRAFTS = {
    items: ["leakcheck-draft-paper", "leakcheck-draft-together", "leakcheck-draft-dev"],
    titles: ["כותרת-טיוטה-סודית", "טיוטה-בינתחומית-סודית", "טיוטת-מפתח-סודית"],
    phrase: "משפט-שאסור-שיופיע-בשום-מקום",
    posts: ["leakcheck-draft-post-phil", "leakcheck-draft-post-dev"],
    article: "leakcheck-draft-article",
  };
  const PUBLISHED = { item: "leakcheck-published-item", post: "leakcheck-published-post-phil" };

  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "draft-leak-"));
    write(root, `items/philosopher/${DRAFTS.items[0]}.md`, item("philosopher", "study", "draft", DRAFTS.titles[0]), DRAFTS.phrase);
    write(root, `items/together/${DRAFTS.items[1]}.md`, item("together", "post", "draft", DRAFTS.titles[1]), DRAFTS.phrase);
    write(root, `items/developer/${DRAFTS.items[2]}.md`, item("developer", "post", "draft", DRAFTS.titles[2]), DRAFTS.phrase);
    write(root, `items/philosopher/${PUBLISHED.item}.md`, item("philosopher", "post", "published", "פורסם"), "גוף גלוי");
    // v1 folders: no longer read by RSS or the sitemap (both are on getPublished()); kept so a regression to v1 reading
    // would surface their draft slugs.
    write(root, `posts/phil/${DRAFTS.posts[0]}.md`, { title: DRAFTS.titles[0], status: "draft", publishedAt: "2025-05-01" }, DRAFTS.phrase);
    write(root, `posts/dev/${DRAFTS.posts[1]}.md`, { title: DRAFTS.titles[2], status: "draft", publishedAt: "2025-05-01" }, DRAFTS.phrase);
    write(root, `posts/phil/${PUBLISHED.post}.md`, { title: "פוסט גלוי", status: "published", publishedAt: "2025-05-01" }, "גוף");
    write(root, `articles/${DRAFTS.article}.md`, { title: DRAFTS.titles[1], status: "draft", publishedAt: "2025-05-01" }, DRAFTS.phrase);
    fs.mkdirSync(path.join(root, "projects"), { recursive: true });
    vi.stubEnv("CONTENT_DIR", root);
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("the fixture really has drafts", () => {
    expect(getItems({ includeDrafts: true }).filter((i) => i.status === "draft")).toHaveLength(3);
  });

  it("RSS: the published v3 item is in, no draft slug, title or body phrase", () => {
    const xml = allFeeds();
    expect(xml).toContain(PUBLISHED.item);
    for (const s of [...DRAFTS.items, ...DRAFTS.posts, DRAFTS.article, ...DRAFTS.titles, DRAFTS.phrase]) expect(xml).not.toContain(s);
  });

  it("sitemap: the published v3 item is in, no draft slug", () => {
    const urls = sitemapText();
    expect(urls).toContain(PUBLISHED.item);
    for (const s of [...DRAFTS.items, ...DRAFTS.posts, DRAFTS.article]) expect(urls).not.toContain(s);
  });
});

// Builds the sitemap and feeds over the whole corpus: ~5s under the full parallel run, so the 5s default is too tight.
describe("draft leak: real corpus", { timeout: 30_000 }, () => {
  const drafts = getItems({ includeDrafts: true }).filter((i) => i.status === "draft");
  const cvFacts: { text: string; status: string }[] = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "content", "cv-facts.json"), "utf8"),
  ).facts ?? [];

  // A site with no drafts is fine: the fixture corpus above always has some.
  it("has items to check, with or without drafts", () => expect(getItems({ includeDrafts: true }).length).toBeGreaterThan(0));

  it("no draft item slug or title is in the feeds or the sitemap", () => {
    const outputs = { rss: allFeeds(), sitemap: sitemapText() };
    for (const [name, text] of Object.entries(outputs))
      for (const d of drafts) {
        expect(text.includes(`"${d.slug}"`) || text.includes(`/${d.slug}/`), `${d.slug} in ${name}`).toBe(false);
        // A title that ends in a number ("... #1") is a prefix of "... #10": match it only when no digit follows.
        const titleRe = new RegExp(d.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!\\d)");
        expect(titleRe.test(text), `title of ${d.slug} in ${name}`).toBe(false);
      }
  });

  it("no CV fact text is in any public output", () => {
    const all = allFeeds() + sitemapText();
    expect(cvFacts.length).toBeGreaterThan(0);
    for (const f of cvFacts) expect(all.includes(f.text), f.text).toBe(false);
  });

  const out = path.join(process.cwd(), "out");
  it.skipIf(!fs.existsSync(out))("no draft slug in the static export (web/out)", () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(html|xml|json|txt)$/.test(e.name)) files.push(p);
      }
    };
    walk(out);
    for (const f of files) {
      const text = fs.readFileSync(f, "utf8");
      for (const d of drafts) expect(text.includes(`/${d.slug}/`) || f.includes(d.slug), `${d.slug} in ${f}`).toBe(false);
    }
  });
});
