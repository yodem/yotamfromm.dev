import { expect, test } from "@playwright/test";

// The breadcrumb trail (a nav of its own between the header and main) and tags that stay in their mode.

test("an item page has a labelled trail ending in the page itself, and the header keeps one nav", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/developer/blog/");
  const href = await page.locator("main .card-grid a").first().getAttribute("href");
  await page.goto(href!);
  const trail = page.getByRole("navigation", { name: "Breadcrumbs" }); // r12: the developer section is English
  await expect(trail).toBeVisible();
  const items = trail.locator("ol li");
  expect(await items.count()).toBe(3);
  await expect(items.first()).toHaveText("Developer");
  await expect(items.nth(1).locator("a")).toHaveAttribute("href", "/developer/blog/");
  await expect(items.last().locator("[aria-current=page]")).toHaveText((await page.locator("h1").first().innerText()).trim());
  expect(await page.locator("header nav").count()).toBe(1);
});

test("on a phone the trail collapses to a back link to the parent", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/developer/cv/");
  const trail = page.getByRole("navigation", { name: "Breadcrumbs" });
  await expect(trail.locator("ol")).toBeHidden();
  const back = trail.getByRole("link", { name: "Back to Developer" });
  await expect(back).toBeVisible();
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(40);
});

test("no trail on the home or a mode's home", async ({ page }) => {
  for (const p of ["/", "/developer/", "/together/", "/philosopher/"]) {
    await page.goto(p);
    await expect(page.locator("nav.crumbs"), p).toHaveCount(0);
  }
});

test("a tag chip leads to the tag page of the item's own mode, listing only that mode", async ({ page }) => {
  for (const mode of ["developer", "together", "philosopher"] as const) {
    await page.goto(`/${mode}/`);
    const post = await page.locator(`a[href^="/${mode}/"][href*="/blog/"], a[href^="/${mode}/posts/"], a[href^="/${mode}/projects/"]`).evaluateAll((as) =>
      (as as HTMLAnchorElement[]).map((a) => a.getAttribute("href")!).find((h) => h.split("/").filter(Boolean).length === 3),
    );
    if (!post) continue;
    await page.goto(post);
    const chip = page.locator("ul.tags a, ul.bt-tags a").first();
    if (!(await chip.count())) continue;
    await expect(chip).toHaveAttribute("href", new RegExp(`^/${mode}/tags/`));
    await chip.click();
    await expect(page).toHaveURL(new RegExp(`/${mode}/tags/`));
    await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
    for (const href of await page.locator("main .card-grid a").evaluateAll((as) => (as as HTMLAnchorElement[]).map((a) => a.getAttribute("href")!))) {
      expect(href.startsWith(`/${mode}/`), href).toBe(true);
    }
  }
});

test("the cross-mode tag page says it covers all modes and links to each mode's page", async ({ page }) => {
  await page.goto(`/tags/${encodeURIComponent("רמב״ם")}/`);
  await expect(page.getByText("מכל חלקי האתר", { exact: false })).toBeVisible();
  await expect(page.locator(".tag-modes a")).toHaveCount(2);
});
