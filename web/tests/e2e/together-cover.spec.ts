import { expect, test } from "@playwright/test";

// r12 (Yotam: together posts kept a full-width cropped strip): a together post's cover is the whole 16:9 picture, under
// 45% of the screen height, never stretched across the page.
for (const [width, height] of [[1440, 900], [2000, 1100], [390, 844]] as const) {
  test(`together post cover at ${width}x${height}: 16:9, under 45% of the screen height`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/together/posts/yahadutechnologia-28/");
    const box = (await page.locator("main .bt-post-image").boundingBox())!;
    expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);
    expect(box.height).toBeLessThanOrEqual(height * 0.45 + 1);
    if (width >= 1024) expect(box.width).toBeLessThan(width * 0.6);
  });
}
