import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ARTICLE_SLUG, signInStub } from "./helpers";

// Stub server (`next start` on a scratch content folder). Public pages are prerendered from published items only
// (dynamicParams = false), so the v3 editor's save must refresh what is already built (revalidatePath): an edit
// shows on the item page, its list and the feeds; unpublishing makes the page a 404 and takes it out of the feeds
// and the sitemap; publishing again brings it back. A slug that did not exist at build time is NOT served until the
// next build (publishing = status + commit, then the deploy rebuilds).
const ADMIN = "1001";
const MODE = "philosopher";
const SLUG = ARTICLE_SLUG; // published in the stub server's scratch content (published.ts), a draft in the repo
const URL = `/philosopher/articles/${SLUG}/`;
const scratch = path.join(process.cwd(), ".e2e-content", "items", MODE, `${SLUG}.md`);

const get = async (ctx: BrowserContext, p: string) => {
  const res = await ctx.request.get(p);
  return { status: res.status(), text: await res.text() };
};

async function save(page: Page, fields: { title?: string; status?: "draft" | "published" }) {
  await page.goto(`/admin/content/item/?mode=${MODE}&slug=${SLUG}`);
  if (fields.title) await page.getByLabel("כותרת").fill(fields.title);
  if (fields.status) await page.getByLabel("מצב").selectOption(fields.status);
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page).toHaveURL(/saved=1/);
}

test.describe.configure({ mode: "serial" });

test("edit, unpublish and republish an item: the page, the list, the feeds and the sitemap follow", async ({ browser }) => {
  test.slow(); // three saves, each rebuilding the pages: over 30s on a loaded machine
  const original = fs.readFileSync(scratch, "utf8");
  const ctx = await browser.newContext();
  await signInStub(ctx.request, ADMIN);
  const page = await ctx.newPage();
  try {
    expect((await get(ctx, URL)).status).toBe(200);

    await save(page, { title: "כותרת חיה אלפא" });
    expect((await get(ctx, URL)).text).toContain("כותרת חיה אלפא");
    expect((await get(ctx, "/philosopher/articles/")).text).toContain("כותרת חיה אלפא");
    expect((await get(ctx, "/rss/all.xml")).text).toContain("כותרת חיה אלפא");
    expect((await get(ctx, "/rss/philosopher.xml")).text).toContain("כותרת חיה אלפא");

    await save(page, { status: "draft" });
    expect((await get(ctx, URL)).status, "unpublished page").toBe(404);
    expect((await get(ctx, "/philosopher/articles/")).text).not.toContain("כותרת חיה אלפא");
    expect((await get(ctx, "/rss/all.xml")).text).not.toContain(SLUG);
    expect((await get(ctx, "/sitemap.xml")).text).not.toContain(SLUG);

    await save(page, { title: "כותרת חיה בטא", status: "published" });
    const back = await get(ctx, URL);
    expect(back.status).toBe(200);
    expect(back.text).toContain("כותרת חיה בטא");
    expect((await get(ctx, "/sitemap.xml")).text).toContain(SLUG);
  } finally {
    fs.writeFileSync(scratch, original); // the scratch copy goes back to how the build saw it
    await ctx.close();
  }
});

test("unknown and draft slugs answer 404 on every item route", async ({ request }) => {
  for (const p of [
    "/philosopher/posts/no-such-post/",
    "/philosopher/articles/no-such/",
    "/together/posts/no-such/",
    "/developer/blog/no-such/",
    "/developer/projects/no-such/",
    // r8 D4/D5: maagarim-reader is a published story now; the owner-hidden projects answer 404 instead
    "/developer/projects/trove-reader-benchmark/",
    "/developer/projects/hebrew-linguistics-data/",
    "/developer/projects/hebrew-book-producer/",
    // israel-wars-final-essay was published by Yotam in admin (2026-12-03), so it no longer answers 404
  ]) {
    expect((await request.get(p)).status(), p).toBe(404);
  }
});
