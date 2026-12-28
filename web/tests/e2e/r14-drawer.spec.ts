// r14 (reader): the open drawer on a phone has a link home, and its mode row fits inside the panel (it was cut off at
// 390px: "Phil…"). Sets its own viewports.
import { expect, test } from "@playwright/test";

for (const width of [360, 390]) {
  for (const path of ["/", "/developer/", "/philosopher/"]) {
    test(`drawer at ${width}px on ${path}: the mode row fits and a link goes home`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      // A tap before hydration does nothing: wait for the drawer's script.
      await expect(page.locator('.menu-panel[data-ready="true"]')).toBeAttached();
      await page.getByRole("button", { name: /^(Menu|תפריט)$/ }).click();
      const panel = page.locator(".menu-panel");
      await expect(panel).toBeVisible();
      await expect(panel.locator(".mode-toggle")).toBeVisible();
      await page.waitForTimeout(400); // the slide-in settles
      const m = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const t = document.querySelector(".mode-toggle")!;
        const p = box(document.querySelector(".menu-panel")!);
        return {
          scroll: t.scrollWidth <= t.clientWidth,
          links: [...t.querySelectorAll("a")].map((a) => {
            const r = box(a);
            return { l: r.left >= p.left - 0.5, r: r.right <= p.right + 0.5, text: a.scrollWidth <= a.clientWidth + 1 };
          }),
        };
      });
      expect(m.scroll, "no horizontal overflow").toBe(true);
      expect(m.links).toHaveLength(3);
      for (const l of m.links) expect(l).toEqual({ l: true, r: true, text: true });
      const home = panel.locator('.section-nav a[href="/"]');
      if (path === "/") await expect(home).toHaveCount(0);
      else {
        await expect(home).toHaveCount(1);
        await expect(home).not.toHaveAttribute("aria-current", "page");
      }
    });
  }
}
