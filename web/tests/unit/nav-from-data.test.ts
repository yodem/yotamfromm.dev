import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ namespace }: { namespace: string }) => (key: string) => `${namespace}:${key}`,
}));

import { navItems } from "@/components/Header";
import { NAV_DATA, loadNavData } from "@/lib/nav-data";

describe("navigation data", () => {
  it("changes only the menu item whose href changes in a fixture copy", async () => {
    const fixture = JSON.parse(readFileSync(new URL("../../content/nav.json", import.meta.url), "utf8"));
    fixture.menus.developer[2].href = "/developer/work/";
    const changedData = loadNavData(fixture);
    const original = await navItems("developer", NAV_DATA);
    const changed = await navItems("developer", changedData);
    const differences = changed.flatMap((item, index) => (item.href !== original[index]?.href || item.label !== original[index]?.label ? [index] : []));

    expect(differences).toEqual([2]);
    expect(changed[2].href).toBe("/developer/work/");
    expect(changed).toHaveLength(original.length);
  });

  it("keeps route and menu href literals out of the components and extracted modules", () => {
    const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
    for (const path of [
      "../../src/components/Header.tsx",
      "../../src/lib/modes.ts",
      "../../src/components/SectionNav.tsx",
    ]) {
      expect(source(path)).not.toMatch(/href:\s*"\//);
    }
    expect(source("../../src/lib/routes.ts")).not.toMatch(/^  "\/developer\//m);
  });
});
