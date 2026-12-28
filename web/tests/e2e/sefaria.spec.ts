import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { itemPath } from "../../src/lib/routes";
import { signInStub } from "./helpers";
import { E2E_PUBLISHED } from "./published";

// H4-14..16 on the stub server (it publishes the philosopher and together fixtures in published.ts). The Sefaria Linker is
// injected by next/script (lazyOnload) after the load event, so the tag is in the DOM, not the server HTML: wait for
// it attached (this works offline too, the tag is attached even if the fetch fails). The citation test needs
// www.sefaria.org and skips itself when it is unreachable.
const SCRIPT = 'script[src="https://www.sefaria.org/linker.v3.js"]';
const SEFARIA = /^https:\/\/www\.sefaria\.org\//;
// Not the article: publish.spec unpublishes and republishes it on the same stub server, in parallel with this spec.
const ITEMS = E2E_PUBLISHED.filter((x) => x.type !== "article").map((x) => itemPath(x));
const PIECE = itemPath(E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!);
const BODY = ".read-body, .bt-prose, .item-body";

async function settle(page: Page) {
  await page.waitForLoadState("load");
  // lazyOnload waits for an idle callback after load; give it a moment before asserting absence.
  await page.evaluate(() => new Promise<void>((r) => (window.requestIdleCallback ?? setTimeout)(() => setTimeout(r, 300))));
}

test.describe("Sefaria Linker: where it loads", () => {
  for (const path of [...ITEMS, "/together/"]) {
    test(`${path}: the linker script is attached after load`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator(SCRIPT)).toHaveCount(1, { timeout: 15_000 });
    });
  }

  test("the philosopher item page has a body container for the linker to scope to", async ({ page }) => {
    await page.goto(PIECE);
    await expect(page.locator(BODY).first()).toBeAttached();
  });

  for (const path of ["/", "/developer/", "/admin/", "/privacy/"]) {
    test(`${path}: no linker script and no request to Sefaria`, async ({ page }) => {
      const hits: string[] = [];
      page.on("request", (r) => {
        if (SEFARIA.test(r.url())) hits.push(r.url());
      });
      await page.goto(path);
      await settle(page);
      await expect(page.locator(SCRIPT)).toHaveCount(0);
      await expect(page.locator("#sefaria-popup")).toHaveCount(0);
      expect(hits).toEqual([]);
    });
  }
});

test.describe("Sefaria Linker: a citation becomes a link (network)", () => {
  test.setTimeout(120_000);

  test.beforeEach(async ({ request }) => {
    let up = false;
    try {
      up = (await request.get("https://www.sefaria.org/api/websites/127.0.0.1", { timeout: 10_000 })).ok();
    } catch {
      up = false;
    }
    test.skip(!up, "www.sefaria.org is unreachable (offline run)");
  });

  test("קהלת ז, יח in the body is linked, the header is not, and axe stays clean with the popup closed", async ({ page }) => {
    // A known citation, added to the body container after hydration and before the lazy script runs.
    await page.addInitScript((body) => {
      window.addEventListener("load", () => {
        const host = document.querySelector(body);
        if (!host) return;
        const p = document.createElement("p");
        p.setAttribute("data-sefaria-fixture", "");
        p.textContent = "וכך כתוב (קהלת ז, יח).";
        host.appendChild(p);
      });
    }, BODY);
    await page.goto(PIECE);
    const link = page.locator("[data-sefaria-fixture] a.sefaria-ref");
    await expect(link).toHaveCount(1, { timeout: 90_000 });
    await expect(link).toHaveAttribute("href", /^https:\/\/www\.sefaria\.org\/Ecclesiastes\.7\.18/);
    // Scoped to the body: nothing in the site header, nav or footer is wrapped.
    await expect(page.locator("header a.sefaria-ref, nav a.sefaria-ref, footer a.sefaria-ref")).toHaveCount(0);
    // One popup element, closed.
    await expect(page.locator("#sefaria-popup")).toHaveCount(1);
    await expect(page.locator("#sefaria-popup")).toBeHidden();
    const bad = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
  });

  // r4 review H4-15: opening a popup draws no CSP report for Sefaria or the popup's Google Fonts (Next's own inline
  // scripts are reported by design while the policy is Report-Only, so only these hosts are counted), and the
  // linker's work after load shifts no layout.
  test("an open popup draws no CSP report for its hosts, and the linker shifts no layout", async ({ page }) => {
    const reports: string[] = [];
    page.on("console", (m) => {
      const t = m.text();
      // a blocked load names its URL first ("Refused to load the stylesheet 'https://…'"); inline/eval reports are Next's
      if (/Refused to (load|connect|frame)/i.test(t) && /'https:\/\/(www\.sefaria\.org|fonts\.(googleapis|gstatic)\.com)/i.test(t)) reports.push(t);
    });
    await page.addInitScript((body) => {
      (window as unknown as { __shift: number }).__shift = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!e.hadRecentInput) (window as unknown as { __shift: number }).__shift += e.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
      window.addEventListener("load", () => {
        const host = document.querySelector(body);
        if (!host) return;
        const p = document.createElement("p");
        p.setAttribute("data-sefaria-fixture", "");
        p.textContent = "וכך כתוב (קהלת ז, יח).";
        host.appendChild(p);
        // the fixture's own insertion may shift what follows it: count only from two frames later (the linker runs
        // on idle after load, later than this)
        requestAnimationFrame(() => requestAnimationFrame(() => ((window as unknown as { __shift: number }).__shift = 0)));
      });
    }, BODY);
    await page.goto(PIECE);
    const link = page.locator("[data-sefaria-fixture] a.sefaria-ref");
    await expect(link).toHaveCount(1, { timeout: 90_000 });
    const shift = await page.evaluate(() => (window as unknown as { __shift: number }).__shift);
    expect(shift).toBeLessThan(0.01);
    await link.click();
    await expect(page.locator("#sefaria-popup")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2_000);
    expect(reports).toEqual([]);
  });
});

// B6: the linker never loads while the admin is signed in (the layouts check the session on the server). The stub
// server's admin is ADMIN_GITHUB_ID=1001; a signed-in reader who is not the admin still gets it.
test.describe("Sefaria Linker: not next to an admin session (B6)", () => {
  test("signed in as the admin: no linker script and no request to Sefaria on an item page", async ({ context }) => {
    await signInStub(context.request, "1001");
    const page = await context.newPage();
    const hits: string[] = [];
    page.on("request", (r) => {
      if (SEFARIA.test(r.url())) hits.push(r.url());
    });
    expect((await page.goto(PIECE))?.status()).toBe(200);
    await settle(page);
    await expect(page.locator(SCRIPT)).toHaveCount(0);
    expect(hits).toEqual([]);
  });

  test("signed in as a reader who is not the admin: the linker still loads", async ({ context }) => {
    await signInStub(context.request, "424242");
    const page = await context.newPage();
    await page.goto(PIECE);
    await expect(page.locator(SCRIPT)).toHaveCount(1, { timeout: 15_000 });
  });
});
