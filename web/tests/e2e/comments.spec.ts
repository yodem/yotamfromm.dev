import { expect, test } from "@playwright/test";
import { POST_MODE, POST_SLUG, POST_URL, alertOf, postComment, signInStub, stubSefaria, uniqueUser, watchConsole } from "./helpers";

// v3 open comments (Phase 3 CommentsSlot in Phase 1's slot), stub server: anyone may comment with a display name and
// an optional email that is never shown; honeypot, 3 per 10 minutes per IP, at most 2 links, admin removal.
// Serial: the shared in-memory database and rate-limit buckets must not interleave. Each test uses its own IP.
test.describe.configure({ mode: "serial" });

const fillAndSend = async (page: import("@playwright/test").Page, name: string, body: string) => {
  await page.getByLabel("שם לתצוגה").fill(name);
  await page.getByLabel("תגובה", { exact: true }).fill(body);
  await page.getByRole("button", { name: "פרסום תגובה" }).click();
};

test.describe("comments", () => {
  test("an anonymous comment shows at once, as escaped text, and its email is never returned", async ({ browser }) => {
    const u = uniqueUser();
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": u.ip } });
    await stubSefaria(ctx);
    const page = await ctx.newPage();
    const errors = watchConsole(page);
    await page.goto(POST_URL);
    await page.getByLabel("מייל (לא חובה)").fill(`reader-${u.id}@example.com`);
    const text = `פוסט יפה <b>bold?</b> ${u.id}`;
    await fillAndSend(page, "קוראת", text);
    const item = page.locator(".comment", { hasText: u.id });
    await expect(item).toBeVisible();
    await expect(item.locator(".comment-body")).toHaveText(text);
    await expect(item.locator(".comment-body")).toHaveAttribute("dir", "auto");
    await expect(item.locator("b")).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "התגובה פורסמה." })).toBeVisible();
    expect(errors).toEqual([]);
    // another reader sees it after a reload; the API never carries the email
    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto(POST_URL);
    await expect(anonPage.locator(".comment", { hasText: u.id })).toBeVisible();
    const api = await anon.request.get(`/api/comments/?mode=${POST_MODE}&slug=${POST_SLUG}`);
    expect(await api.text()).not.toContain(`reader-${u.id}@example.com`);
    expect(await api.text()).not.toMatch(/"email"/);
    await ctx.close();
    await anon.close();
  });

  test("a third link is rejected with a clear Hebrew message, and the text is kept", async ({ browser }) => {
    const u = uniqueUser();
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": u.ip } });
    await stubSefaria(ctx);
    const page = await ctx.newPage();
    await page.goto(POST_URL);
    const body = `ראו https://a.example https://b.example https://c.example ${u.id}`;
    await fillAndSend(page, "קורא", body);
    await expect(alertOf(page)).toContainText("אפשר לצרף עד 2 קישורים");
    await expect(page.getByLabel("תגובה", { exact: true })).toHaveValue(body);
    await expect(page.locator(".comment", { hasText: u.id })).toHaveCount(0);
    // two links are fine
    await page.getByLabel("תגובה", { exact: true }).fill(`שני קישורים https://a.example https://b.example ${u.id}`);
    await page.getByRole("button", { name: "פרסום תגובה" }).click();
    await expect(page.locator(".comment", { hasText: u.id })).toBeVisible();
    await ctx.close();
  });

  test("the 4th comment in 10 minutes from one IP is 429 with Retry-After, and the page says so", async ({ browser, request }) => {
    const u = uniqueUser();
    for (let i = 1; i <= 3; i++) expect((await postComment(request, `c${i} ${u.id}`, u.ip)).status()).toBe(201);
    const api = await postComment(request, `api 4 ${u.id}`, u.ip);
    expect(api.status()).toBe(429);
    expect(Number(api.headers()["retry-after"])).toBeGreaterThan(0);
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": u.ip } });
    await stubSefaria(ctx);
    const page = await ctx.newPage();
    await page.goto(POST_URL);
    await fillAndSend(page, "קורא", `fourth ${u.id}`);
    await expect(alertOf(page)).toContainText("נשלחו יותר מדי תגובות");
    // another IP is not in that bucket
    expect((await postComment(request, `other ip ${u.id}`, uniqueUser().ip)).status()).toBe(201);
    await ctx.close();
  });

  test("validation: too long, too many links, empty, no name, honeypot, unknown field, a developer item, bad origin, not JSON", async ({ request }) => {
    const send = (extra: Record<string, unknown>, headers: Record<string, string> = {}) => postComment(request, "שלום", uniqueUser().ip, extra, headers);
    let r = await send({ body: "a".repeat(2001) });
    expect([r.status(), (await r.json()).error]).toEqual([400, "too_long"]);
    r = await send({ body: "https://a.example https://b.example https://c.example" });
    expect([r.status(), (await r.json()).error]).toEqual([400, "too_many_links"]);
    r = await send({ body: "   " });
    expect([r.status(), (await r.json()).error]).toEqual([400, "empty"]);
    r = await send({ name: "  " });
    expect([r.status(), (await r.json()).error]).toEqual([400, "name_required"]);
    // honeypot: answered like a success (the bot learns nothing), stored nowhere
    const marker = `honeypot-${Date.now()}`;
    r = await send({ body: marker, website: "http://spam.example" });
    expect(r.status()).toBe(201);
    expect((await r.json()).comment.id).toBe(0);
    expect(await (await request.get(`/api/comments/?mode=${POST_MODE}&slug=${POST_SLUG}`)).text()).not.toContain(marker);
    r = await send({ authorId: "github:1", status: "visible" });
    expect(r.status()).toBe(400);
    r = await send({ mode: "developer", slug: "claude-writes-codex-reviews" }); // developer: comments off
    expect(r.status()).toBe(404);
    r = await send({ slug: "no-such-item" });
    expect(r.status()).toBe(404);
    r = await send({}, { origin: "https://evil.example" });
    expect(r.status()).toBe(403);
    const form = await request.post("/api/comments/", { form: { mode: POST_MODE, slug: POST_SLUG, name: "x", body: "x" } });
    expect(form.status()).toBe(415);
  });
});

test.describe("comment hostile input", () => {
  test("html stays text, javascript: is not an anchor, http links carry rel=nofollow ugc", async ({ browser }) => {
    const u = uniqueUser();
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": u.ip } });
    await stubSefaria(ctx);
    const page = await ctx.newPage();
    let dialogs = 0;
    page.on("dialog", (d) => {
      dialogs++;
      void d.dismiss();
    });
    await page.goto(POST_URL);
    const text = `<img src=x onerror=alert(1)> javascript:alert(1) [x](javascript:alert(2)) <script>alert(3)</script> https://example.com/a ${u.id}`;
    await fillAndSend(page, "<b>name</b>", text);
    const item = page.locator(".comment", { hasText: u.id });
    await expect(item).toBeVisible();
    await expect(item.locator(".comment-body")).toContainText("<img src=x onerror=alert(1)>");
    await expect(item.locator(".comment-body")).toContainText("<script>alert(3)</script>");
    await expect(item.locator("img, script, b, i")).toHaveCount(0);
    const hrefs = await item.locator("a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")));
    expect(hrefs).toEqual(["https://example.com/a"]);
    await expect(item.locator('a[href^="https://example.com"]')).toHaveAttribute("rel", /nofollow ugc/);
    await page.reload();
    const again = page.locator(".comment", { hasText: u.id });
    await expect(again).toBeVisible();
    await expect(again.locator("img, script, b")).toHaveCount(0);
    expect(dialogs).toBe(0);
    await ctx.close();
  });
});

test.describe("moderation", () => {
  test("the admin removes a comment with a reason; it disappears publicly and the list keeps the audit", async ({ browser, request }) => {
    const reader = uniqueUser();
    const created = await postComment(request, `spam 1 ${reader.id}`, reader.ip);
    expect(created.status()).toBe(201);
    const id = (await created.json()).comment.id;

    const admin = await browser.newContext();
    await signInStub(admin.request, "1001");
    // the API refuses a removal that lacks the CSRF header (after the allowlist check passes)
    const noToken = await admin.request.delete(`/api/admin/comments/${id}/`, { data: { reason: "x" } });
    expect(noToken.status()).toBe(403);

    const apage = await admin.newPage();
    await apage.goto("/admin/comments/");
    const row = apage.locator("li", { hasText: `spam 1 ${reader.id}` });
    await expect(row).toBeVisible();
    await row.getByLabel(`סיבת ההסרה של תגובה ${id}`).fill("ספאם");
    await row.getByRole("button", { name: "הסרת התגובה" }).click();
    await expect(row.getByRole("status")).toHaveText("התגובה הוסרה.");

    const list = await (await request.get(`/api/comments/?mode=${POST_MODE}&slug=${POST_SLUG}`)).json();
    expect(list.comments.some((c: { id: number }) => c.id === id)).toBe(false);
    const anon = await browser.newContext();
    const page = await anon.newPage();
    await page.goto(POST_URL);
    await expect(page.getByLabel("שם לתצוגה")).toBeVisible();
    await expect(page.locator(".comment", { hasText: reader.id })).toHaveCount(0);

    await apage.reload();
    const removed = apage.locator("li", { hasText: `spam 1 ${reader.id}` });
    await expect(removed).toHaveAttribute("data-status", "removed");
    await expect(removed).toContainText("ספאם");
    await admin.close();
    await anon.close();
  });
});
