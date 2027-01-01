import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// r2 shell in a real browser: S2 the collapsed mode toggle, S3 the icon-only theme toggle, the ways into the search
// page (header link, phone menu, Ctrl or Cmd and K) and the header's fit, at desktop and at 375px, in both themes and with reduced motion.
// Meant for the bare server (no env): run it in the "bare" project. It sets its own viewports (1280 and 375).

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).include(".site-header").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

for (const size of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "phone", width: 375, height: 812 },
]) {
  test.describe(`shell at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("S2 / r8 G1: all three mode names are always shown in full, the current one marked", async ({ page }) => {
      await page.goto("/developer/");
      // r8 G1 / R-UX-17: on a phone the switch lives in the drawer, so open it first.
      // r12: the developer section is English, so its mode bar and drawer button are too.
      if (size.name === "phone") await page.getByRole("button", { name: "Menu" }).click();
      const toggle = page.locator(".mode-toggle");
      const links = toggle.getByRole("link");
      await expect(links).toHaveCount(3);
      await expect(toggle.getByRole("link", { name: "Developer" })).toHaveAttribute("aria-current", "true");
      await expect(toggle.getByRole("link", { name: "יחד" })).toBeVisible();
      await expect(toggle.getByRole("link", { name: "פילוסוף" })).toBeVisible();
      await expect(toggle.locator('a[aria-current="true"]')).toHaveCount(1);

      // The old collapsed dot-and-initial form read as truncated text: every name is laid out, unfocused and unhovered.
      await page.mouse.move(0, size.height - 1);
      // r14 (reader): the two Hebrew names stay Hebrew on the English page.
      for (const n of ["Developer", "יחד", "פילוסוף"]) {
        const name = toggle.locator(".mode-name", { hasText: n });
        expect((await name.boundingBox())?.width ?? 0, n).toBeGreaterThan(10);
        expect(await name.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${n} not clipped`).toBe(true);
      }

      // The page does not scroll sideways.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test("S2: moving the pointer onto a shrunk mode and clicking it goes to that mode", async ({ page }) => {
      test.skip(size.name === "phone", "no hover on phones: a tap navigates directly");
      await page.goto("/philosopher/");
      const dot = page.locator('.mode-toggle a[data-target="developer"] .mode-dot');
      const b = (await dot.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      // Hover opens that link's name, and the link stays under the pointer.
      const name = page.locator('.mode-toggle a[data-target="developer"] .mode-name');
      await expect.poll(async () => (await name.boundingBox())?.width ?? 0).toBeGreaterThan(10);
      await page.mouse.down();
      await page.mouse.up();
      await page.waitForURL(/\/(developer|together)\//);
      expect(new URL(page.url()).pathname).toBe("/developer/");
    });

    test("S2: on a shared page all three names show", async ({ page }) => {
      await page.goto("/about/");
      const toggle = page.locator(".mode-toggle");
      await expect(toggle.locator("a[aria-current]")).toHaveCount(0);
      for (const n of ["Developer", "יחד", "פילוסוף"]) {
        expect((await toggle.locator(".mode-name", { hasText: n }).boundingBox())?.width ?? 0).toBeGreaterThan(10);
      }
    });

    test("S3: the theme toggle is an icon with a name and a pressed state, and switches the theme", async ({ page }) => {
      await page.goto("/");
      const button = page.locator("button.theme-toggle");
      await expect(button).toHaveAccessibleName("ערכת נושא כהה");
      expect((await button.innerText()).trim()).toBe("");
      const before = await page.locator("html").getAttribute("data-theme");
      await expect(button).toHaveAttribute("aria-pressed", before === "dark" ? "true" : "false");
      await button.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", before === "dark" ? "light" : "dark");
      await expect(button).toHaveAttribute("aria-pressed", before === "dark" ? "false" : "true");
    });

    test("S1: search is reached from the header or the phone menu, in the language of the section", async ({ page }) => {
      for (const [from, to, menu, name] of [
        ["/philosopher/", "/search/", "תפריט", "חיפוש באתר"],
        ["/developer/", "/developer/search/", "Menu", "Search the site"],
      ]) {
        await page.goto(from);
        if (size.name === "phone") {
          await expect(page.locator(".site-header .search-entry")).toBeHidden();
          await expect(page.locator('.menu-panel[data-ready="true"]')).toBeAttached();
          await page.getByRole("button", { name: menu }).click();
          const input = page.locator(".menu-panel").getByRole("textbox", { name });
          await expect(input).not.toBeFocused();
          await input.fill("agent");
          await input.press("Enter");
          await expect(page.locator("main .hit").first()).toBeVisible();
          await expect(page).toHaveURL(new RegExp(`${to}$`)); // the words leave the address on arrival
          await expect(page.locator("input[data-search-page-field]")).toHaveValue("agent");
        } else {
          await expect(page.locator(".menu-panel .drawer-search")).toBeHidden();
          const entry = page.locator(".site-header .search-entry");
          await expect(entry).not.toHaveAttribute("aria-current");
          await entry.click();
          await expect(page).toHaveURL(new RegExp(`${to}$`));
          await expect(entry).toHaveAttribute("aria-current", "page");
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      }
    });

    test("search opens with Ctrl or Cmd and K, by the key's place, and goes to the field on a search page", async ({ page }) => {
      for (const [from, to, keys] of [["/developer/blog/", "/developer/search/", "Control+KeyK"], ["/about/", "/search/", "Meta+KeyK"]]) {
        await page.goto(from);
        await expect(page.locator('.menu-panel[data-ready="true"]')).toBeAttached();
        await page.keyboard.press(keys);
        await expect(page).toHaveURL(new RegExp(`${to}$`));
        await expect(page.locator('.menu-panel[data-ready="true"]')).toBeAttached();
        const input = page.locator("input[data-search-page-field]");
        await input.fill("agent");
        await input.blur();
        // a Hebrew layout gives another letter for the same key
        await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyK", key: "ל", ctrlKey: true })));
        await expect(input).toBeFocused();
        await expect(input).toHaveValue("agent");
      }
    });

    test("search from the header on a search page keeps the words", async ({ page }) => {
      await page.goto("/search/#q=agent");
      await expect(page.locator("main .hit").first()).toBeVisible();
      if (size.name === "phone") {
        await page.getByRole("button", { name: "תפריט" }).click();
        const input = page.locator(".menu-panel").getByRole("textbox", { name: "חיפוש באתר" });
        await input.fill("קאנט");
        await input.press("Enter");
        await expect(page.locator(".menu-panel")).toBeHidden();
        await expect(page.locator("input[data-search-page-field]")).toHaveValue("קאנט");
        await expect(page).toHaveURL(/\/search\/$/);
        await expect(page.locator("main .hit-title", { hasText: "קאנט" }).first()).toBeVisible();
        await expect(page.getByRole("heading", { name: "תוצאות החיפוש" })).toBeFocused();
      } else {
        await page.locator(".site-header .search-entry").click();
        await expect(page.locator("input[data-search-page-field]")).toBeFocused();
        await expect(page.locator("input[data-search-page-field]")).toHaveValue("agent");
        // the mode switch still leads to a mode's home
        await expect(page.locator('.mode-toggle a[data-target="developer"]')).toHaveAttribute("href", "/developer/");
      }
    });

    for (const route of ["/", "/developer/", "/together/", "/philosopher/"]) {
      for (const theme of ["light", "dark"] as const) {
        test(`A2: header axe 0 on ${route} in ${theme}, toggle expanded, reduced motion`, async ({ browser, baseURL }) => {
          const ctx = await browser.newContext({ baseURL, viewport: { width: size.width, height: size.height }, reducedMotion: "reduce" });
          await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
          const page = await ctx.newPage();
          await page.goto(route);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          expect(await axe(page), "closed").toEqual([]);
          await page.locator(".mode-toggle a").first().focus();
          expect(await axe(page), "toggle expanded").toEqual([]);
          await ctx.close();
        });
      }
    }
  });
}

for (const width of [360, 390]) {
  test(`the English phone header is one row at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("/developer/");
    const mid = (sel: string) => page.locator(sel).first().boundingBox().then((b) => b!.y + b!.height / 2);
    const brand = await mid(".site-header .brand");
    for (const sel of [".site-header .theme-toggle", ".site-header .menu-button"]) expect(Math.abs((await mid(sel)) - brand), sel).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("S5: the footer has no quote", async ({ page }) => {
  await page.goto("/developer/");
  await expect(page.locator(".site-footer blockquote, .site-footer figure")).toHaveCount(0);
});

for (const width of [1024, 1100, 1152, 1279, 1280, 1440, 2000]) {
  test(`the header with search is one row with nothing overlapping at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/developer/", "/developer/search/", "/developer/blog/", "/together/", "/philosopher/", "/search/"]) {
      await page.goto(path);
      await expect(page.locator(".site-header .search-entry"), path).toBeVisible();
      const g = await page.evaluate(async () => {
        await document.fonts.ready;
        const boxes = [...document.querySelectorAll(".site-header :is(.brand, .section-nav li, .mode-toggle, .search-entry, .theme-toggle)")]
          .map((e) => e.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        const row = document.querySelector(".header-inner")!.getBoundingClientRect();
        return {
          inside: boxes[0].left >= row.left && boxes.at(-1)!.right <= row.right,
          apart: boxes.slice(1).every((b, i) => b.left >= boxes[i].right),
          oneRow: row.height < 60,
          noScroll: document.documentElement.scrollWidth <= window.innerWidth,
        };
      });
      expect(g, path).toEqual({ inside: true, apart: true, oneRow: true, noScroll: true });
    }
  });
}
