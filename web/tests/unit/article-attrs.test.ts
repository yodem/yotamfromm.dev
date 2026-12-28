import { describe, expect, it } from "vitest";
import { gaArticleAttrs } from "@/lib/analytics/article-attrs";

describe("gaArticleAttrs", () => {
  it("describes a published item with a series", () => {
    expect(gaArticleAttrs({ mode: "philosopher", type: "post", lang: "he", status: "published", series: { slug: "friendship" } })).toEqual({
      "data-ga-mode": "philosopher",
      "data-ga-type": "post",
      "data-ga-series": "friendship",
      "data-ga-lang": "he",
    });
  });
  it("marks a draft to be skipped", () => {
    expect(gaArticleAttrs({ mode: "developer", type: "post", lang: "en", status: "draft" })["data-ga-skip"]).toBe("");
  });
  it("omits the series when there is none", () => {
    const a = gaArticleAttrs({ mode: "together", type: "post", lang: "he", status: "published" });
    expect("data-ga-series" in a).toBe(false);
    expect("data-ga-skip" in a).toBe(false);
  });
});
