// r10 A4 (F302, F306): the agent rows (now inside the export panel, no longer a block under the contents), and the copy fallback on a plain-http page.
// Run against a PREVIEW_DRAFTS=1 build, where the philosopher article (a draft in the committed content) is served.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { getPublished } from "../../src/lib/items";
import { agentActionsLabels } from "../../src/lib/agents/copy";
import { siteUrl } from "../../src/lib/site";

// r12: the developer section is English, the philosopher and the home stay Hebrew.
const L_HE = agentActionsLabels("he");
const L_EN = agentActionsLabels("en");
const L = L_HE;
const openPanel = async (page: Page) => {
  await page.locator(".item-export .export-toggle").click();
  await expect(page.locator(".item-export .export-panel")).toBeVisible();
};
const POST = getPublished({ mode: "developer" }).find((i) => i.type === "post" && /^##\s/m.test(i.body))!;
const POST_PATH = `/developer/blog/${POST.slug}/`;
const ARTICLE_PATH = "/philosopher/articles/religious-progress-kant-hermann-cohen/";

test.use({ viewport: { width: 1280, height: 900 } });

async function bad(page: Page) {
  const r = await new AxeBuilder({ page }).analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" ;; ")}`);
}

for (const [name, path] of [["developer post", POST_PATH], ["philosopher article", ARTICLE_PATH]] as const) {
  test.describe(name, () => {
    const L = path.startsWith("/developer/") ? L_EN : L_HE;
    test("rows are in visual order, keyboard order is the same, hrefs are right", async ({ page }) => {
      await page.goto(path);
      await openPanel(page);
      const rows = page.locator(".item-export .export-panel .agent-rows .agent-row");
      const labels = await rows.locator(".agent-label").allInnerTexts();
      const want = [L.copyPage, L.viewMd, L.llms, L.openClaude, L.openChatgpt];
      if (path.startsWith("/philosopher/")) want.push(L.downloadDocx);
      expect(labels).toEqual(want);
      const ys = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
      expect([...ys].sort((a, b) => a - b)).toEqual(ys);

      // Tab walks them in the same order (the llms row's copy-link button follows its link)
      await rows.first().focus();
      const seen: string[] = [];
      for (let i = 0; i < want.length + 1; i++) {
        seen.push(await page.evaluate(() => document.activeElement?.querySelector(".agent-label")?.textContent ?? document.activeElement?.getAttribute("aria-label") ?? ""));
        await page.keyboard.press("Tab");
      }
      const expectedKeys = [...want];
      expectedKeys.splice(3, 0, L.copyLlmsLink);
      expect(seen).toEqual(expectedKeys);

      const md = `${siteUrl()}${path.replace(/\/$/, "")}.md`;
      const prompt = L.prompt.replace("{url}", md);
      await expect(rows.nth(1)).toHaveAttribute("href", `${path.replace(/\/$/, "")}.md`);
      await expect(rows.nth(2)).toHaveAttribute("href", "/llms.txt");
      await expect(rows.nth(3)).toHaveAttribute("href", `https://claude.ai/new?q=${encodeURIComponent(prompt)}`);
      await expect(rows.nth(4)).toHaveAttribute("href", `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`);
      for (const i of [1, 2, 3, 4]) {
        await expect(rows.nth(i)).toHaveAttribute("target", "_blank");
        await expect(rows.nth(i)).toHaveAttribute("rel", /noopener/);
      }
      expect(decodeURIComponent((await rows.nth(3).getAttribute("href"))!)).toContain(md);
    });

    for (const theme of ["light", "dark"]) {
      test(`axe 0 (${theme})`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await openPanel(page);
        expect(await bad(page)).toEqual([]);
      });
    }
  });
}

test.describe("copy without navigator.clipboard (the plain-http review link)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // delete the instance property and the prototype accessor: the page sees no async clipboard at all
      try {
        delete (navigator as unknown as Record<string, unknown>).clipboard;
      } catch {}
      try {
        delete (Navigator.prototype as unknown as Record<string, unknown>).clipboard;
      } catch {}
      const w = window as unknown as { __copied: string[] };
      w.__copied = [];
      const orig = document.execCommand.bind(document);
      document.execCommand = (cmd: string, ...rest: [boolean?, string?]) => {
        const ok = orig(cmd, ...rest);
        if (cmd === "copy") w.__copied.push(`${ok}:${document.activeElement?.tagName}:${(document.activeElement as HTMLTextAreaElement | null)?.value?.slice(0, 40) ?? ""}`);
        return ok;
      };
    });
  });

  for (const [label, key] of [["copy the page", "copyPage"], ["copy the llms.txt link", "copyLlmsLink"]] as const) {
    test(label, async ({ page }) => {
      await page.goto(POST_PATH);
      expect(await page.evaluate(() => navigator.clipboard)).toBeUndefined();
      await openPanel(page);
      const target = page.locator(".item-export .export-panel").getByRole("button", { name: L_EN[key] });
      await target.click();
      await expect(page.locator(".item-export .export-panel .agent-status")).toHaveText(L_EN.copied);
      const log = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
      expect(log.length).toBeGreaterThan(0);
      expect(log[0]).toMatch(/^true:TEXTAREA:/);
      if (key === "copyLlmsLink") expect(log[0]).toContain("/llms.txt");
      else expect(log[0].length).toBeGreaterThan("true:TEXTAREA:".length); // the page's Markdown, not empty
      // the copy leaves no textarea behind, and the failure message is not shown
      await expect(page.locator("textarea")).toHaveCount(0);
      await expect(page.getByText(L_EN.copyFailed)).toHaveCount(0);
    });
  }

  test("the floating avatar menu copies the same way", async ({ page }) => {
    await page.goto("/");
    await page.locator(".guide-avatar-toggle").click();
    await page.locator(".guide-avatar-panel").getByRole("button", { name: L.copyLlmsLink }).click();
    await expect(page.locator(".guide-avatar-panel .agent-status")).toHaveText(L.copied);
  });

  test("the failure message shows only when both ways fail", async ({ page }) => {
    await page.addInitScript(() => {
      document.execCommand = () => false;
    });
    await page.goto(POST_PATH);
    await openPanel(page);
    await page.locator(".item-export .export-panel").getByRole("button", { name: L_EN.copyLlmsLink }).click();
    await expect(page.locator(".item-export .export-panel .agent-status")).toHaveText(L_EN.copyFailed);
  });
});

test("the floating avatar menu has the same rows", async ({ page }) => {
  await page.goto(POST_PATH);
  await openPanel(page);
  const inPanel = await page.locator(".item-export .export-panel .agent-row .agent-label").allInnerTexts();
  await page.keyboard.press("Escape");
  await page.locator(".guide-avatar-toggle").click();
  expect(await page.locator(".guide-avatar-panel .agent-row .agent-label").allInnerTexts()).toEqual(inPanel);
});
