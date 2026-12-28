import { expect, test } from "@playwright/test";
import { MERGED_TAG_REDIRECTS } from "../../src/lib/redirects";

// R3: the middle mode moved from /between to /together. Every old URL answers a permanent redirect (308).
// Follows the chain by hand (trailingSlash may add its own 308 hop first) and checks each hop is permanent.
async function chain(request: import("@playwright/test").APIRequestContext, from: string) {
  const hops: { status: number; location: string }[] = [];
  let url = from;
  for (let i = 0; i < 4; i++) {
    const res = await request.get(url, { maxRedirects: 0 });
    if (res.status() < 300 || res.status() >= 400) return { hops, final: url, status: res.status() };
    const location = new URL(res.headers()["location"], "http://x").pathname;
    hops.push({ status: res.status(), location });
    url = location;
  }
  throw new Error(`too many redirects from ${from}`);
}

for (const [from, to] of [
  ["/between/", "/together/"],
  ["/between", "/together/"],
  ["/between/posts/yahadutechnologia-01/", "/together/posts/yahadutechnologia-01/"],
  ["/between/series/yahadutechnologia/", "/together/series/yahadutechnologia/"],
  ["/rss/between.xml", "/rss/together.xml"],
] as const) {
  test(`${from} → ${to} (308)`, async ({ request }) => {
    const r = await chain(request, from);
    expect(r.hops.length).toBeGreaterThan(0);
    for (const h of r.hops) expect(h.status).toBe(308);
    expect(r.final).toBe(to);
  });
}

test("every merged tag's old address ends, by permanent redirects, on a page that opens", async ({ request }) => {
  for (const { source, destination } of MERGED_TAG_REDIRECTS) {
    const r = await chain(request, source);
    expect(r.hops.length, source).toBeGreaterThan(0);
    for (const h of r.hops) expect(h.status, source).toBe(308);
    expect(r.final, source).toBe(destination);
    expect(r.status, destination).toBe(200);
  }
});

test("/together/ is the middle mode, titled יחד", async ({ page }) => {
  const res = await page.goto("/together/");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("יחד");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "together");
});
