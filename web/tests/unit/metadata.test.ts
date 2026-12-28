import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ogImagePath, pageMetadata } from "../../src/lib/metadata";
import robots from "../../src/app/robots";
import sitemap from "../../src/app/sitemap";

type OG = { type: string; locale: string; alternateLocale: string[]; title: string; url: string; images: { url: string; width: number; height: number }[]; publishedTime?: string };

describe("pageMetadata: Open Graph and Twitter", () => {
  it("a developer post is og:type article with its dates, en_US, the English site name and its mode's card", () => {
    const m = pageMetadata("/developer/blog/x/", "A post", "A summary", { type: "article", publishedTime: "2026-10-21", modifiedTime: "2026-10-22" });
    const og = m.openGraph as unknown as OG;
    expect(og.type).toBe("article");
    expect(og.publishedTime).toBe("2026-10-21");
    expect(og.locale).toBe("en_US");
    expect(og.alternateLocale).toBeUndefined();
    expect(og.title).toBe("A post | Yotam Fromm");
    expect(og.url).toBe("/developer/blog/x/");
    expect(og.images[0].url).toBe("/og/dev.jpg");
    expect(m.alternates).toEqual({
      canonical: "/developer/blog/x/",
      types: { "text/markdown": "/developer/blog/x.md", "text/plain": "/developer/blog/x.txt", "application/rss+xml": "/rss/all.xml" },
    });
    expect(m.twitter).toMatchObject({ card: "summary_large_image", title: "A post | Yotam Fromm", images: ["/og/dev.jpg"] });
  });

  it("the Hebrew sections stay he_IL with the Hebrew site name; only the developer section is en_US (r12)", () => {
    for (const p of ["/", "/together/posts/", "/philosopher/articles/", "/about/"]) {
      const og = pageMetadata(p, "כותרת", "תקציר").openGraph as unknown as OG;
      expect(og.locale, p).toBe("he_IL");
      if (p !== "/") expect(og.title, p).toBe("כותרת | יותם פרום");
    }
    expect((pageMetadata("/developer/cv/", "CV", "x").openGraph as unknown as OG).locale).toBe("en_US");
  });

  it("other pages are og:type website; each mode has its own card", () => {
    const ph = pageMetadata("/philosopher/articles/", "T", "D").openGraph as unknown as OG;
    expect(ph.type).toBe("website");
    expect(ph.images[0].url).toBe("/og/phil.jpg");
    expect((pageMetadata("/", "Home", "D").openGraph as unknown as OG).images[0].url).toBe("/og/home.jpg");
    expect((pageMetadata("/together/", "B", "D").openGraph as unknown as OG).images[0].url).toBe("/og/together.jpg");
    expect((pageMetadata("/about/", "About", "D").openGraph as unknown as OG).images[0].url).toBe("/og/home.jpg");
  });

  it("each card image exists as a 1200x630 JPEG under 300 KB in public/og", () => {
    for (const scene of ["home", "dev", "together", "phil"] as const) {
      const buf = fs.readFileSync(path.join(process.cwd(), "public", ogImagePath(scene)));
      expect(buf.readUInt16BE(0)).toBe(0xffd8);
      expect(buf.length).toBeLessThan(300_000);
      // The frame header (SOF0 or SOF2) holds the height then the width.
      let i = 2;
      while (buf[i + 1] !== 0xc0 && buf[i + 1] !== 0xc2) i += 2 + buf.readUInt16BE(i + 2);
      expect([buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]).toEqual([1200, 630]);
    }
  });
});

// Builds the sitemap and feeds over the whole corpus: ~5s under the full parallel run, so the 5s default is too tight.
describe("robots.txt and sitemap", { timeout: 30_000 }, () => {
  it("robots disallows /admin and /api and points at the sitemap", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toEqual(expect.arrayContaining(["/admin", "/api"]));
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it("the sitemap lists public pages only, with no locale prefix", () => {
    const urls = sitemap().map((s) => new URL(s.url).pathname);
    expect(urls.length).toBeGreaterThan(15);
    expect(urls.some((u) => /^\/(en|he)\//.test(u))).toBe(false);
    expect(urls.some((u) => /\/(admin|api|rss)\b/.test(u))).toBe(false);
    expect(urls).toContain("/developer/projects/academic-writer/");
    expect(urls).toContain("/philosopher/blog/");
    expect(urls.some((u) => u.includes("maagarim-reader"))).toBe(true); // published in round 6 (G12)
    expect(urls.some((u) => u.includes("israel-wars-final-essay/"))).toBe(true); // published by Yotam in admin, 2026-12-03
  });
});
