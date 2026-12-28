import { expect, test } from "@playwright/test";
// P6 on the stub server (E2E_STUB=1: PGlite, every item visible). One count per visitor per item per day; bots and
// cross-site posts are not counted. Serial: one shared in-memory database. The item is a published developer project
// that no other spec opens or counts: other stub files run in parallel and count views on the shared post
// (cards.spec, philosopher-stub.spec), which made "before + 1" read 2 under load (r3 integration run).
const MODE = "developer";
const SLUG = "anki";
test.describe.configure({ mode: "serial" });

const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

test.describe("view count", () => {
  test("counts a visitor once a day, ignores bots, refuses cross-site posts", async ({ playwright, baseURL }) => {
    const ip = `198.51.100.${Math.floor(Math.random() * 200) + 20}`;
    const ua = `${BROWSER_UA} e2e-${Date.now()}`;
    const ctx = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": ip } });
    const count = async () => (await (await ctx.get(`/api/views/?items=${MODE}/${SLUG}`)).json()).counts[`${MODE}/${SLUG}`] as number;
    const send = (headers: Record<string, string>) =>
      ctx.post("/api/views/", { headers: { "content-type": "application/json", ...headers }, data: { mode: MODE, slug: SLUG } });

    const before = await count();
    const first = await send({ origin: baseURL!, "user-agent": ua });
    expect(first.status()).toBe(200);
    expect(await first.json()).toEqual({ counted: true, views: before + 1 });
    expect(await (await send({ origin: baseURL!, "user-agent": ua })).json()).toEqual({ counted: false, views: before + 1 });
    expect(await (await send({ origin: baseURL!, "user-agent": "Googlebot/2.1" })).json()).toEqual({ counted: false, views: before + 1 });
    expect((await send({ origin: "https://evil.example", "user-agent": ua })).status()).toBe(403);
    expect(await count()).toBe(before + 1);
    await ctx.dispose();
  });

  test("an unknown item is a 404", async ({ request, baseURL }) => {
    const res = await request.post("/api/views/", {
      headers: { "content-type": "application/json", origin: baseURL!, "user-agent": BROWSER_UA },
      data: { mode: MODE, slug: "no-such-item-anywhere" },
    });
    expect(res.status()).toBe(404);
  });
});
