import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EPIGRAPH, EPIGRAPH_REF, SITE_NAME } from "@/lib/site";

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? walk(f) : [f];
  });
}

describe("site constants", () => {
  it("the epigraph is exactly Ecclesiastes 7:18 as Yotam gave it", () => {
    expect(EPIGRAPH).toBe("טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ כִּי יְרֵא אֱלֹהִים יֵצֵא אֶת כֻּלָּם.");
    expect(EPIGRAPH_REF).toBe("קהלת ז, יח");
    expect(SITE_NAME).toBe("יותם פרום");
  });

  it("no source or message file carries the v1 epigraph, 'Reading this year' or 'phil' in copy", () => {
    const files = [...walk(path.join(process.cwd(), "src")), ...walk(path.join(process.cwd(), "messages"))].filter((f) => /\.(tsx?|json)$/.test(f));
    for (const f of files) {
      const text = fs.readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/טוֹבִים הַשְּׁנַיִם|Two are better|Reading this year|קורא השנה|קוראים השנה|reading-now/);
    }
    const he = fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8");
    expect(he).not.toMatch(/\bphil\b/i);
  });
});

describe("siteUrl (regression: an empty SITE_URL crashed every page with new URL(''))", () => {
  it("treats an empty SITE_URL as unset", async () => {
    const { vi } = await import("vitest");
    const { siteUrl } = await import("@/lib/site");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "");
    expect(siteUrl()).toBe("https://yotamfromm.example");
    vi.stubEnv("SITE_URL", "http://127.0.0.1:4400/");
    expect(siteUrl()).toBe("http://127.0.0.1:4400");
    vi.unstubAllEnvs();
  });
});
