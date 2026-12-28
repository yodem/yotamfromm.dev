// CMS entry editor (G23 part 2): the pure field model, slugs, templates, options and the Markdown toolbar.
import { describe, expect, it } from "vitest";
import { applyAction } from "../../src/components/admin/cms/editor/MarkdownEditor";
import { COLLECTIONS } from "../../src/lib/cms/collections";
import {
  COVER_PROVIDERS,
  ENTRY_MODES,
  ENTRY_TYPES,
  entryPath,
  outlineOf,
  parseTags,
  validateDraft,
  validateField,
  wordCount,
} from "../../src/lib/cms/editor/fields";
import { editorOptions } from "../../src/lib/cms/editor/options";
import { resolveCollection, toEntryCollection } from "../../src/lib/cms/editor/registry";
import { slugify, suggestSlug } from "../../src/lib/cms/editor/slug";
import { newDraft, TEMPLATES } from "../../src/lib/cms/editor/templates";
import { itemPath } from "../../src/lib/routes";
import { IMAGE_PROVIDERS, MODES, TYPES, type Item } from "../../src/lib/schema";

const draft = (over: Partial<ReturnType<typeof newDraft>> = {}) => ({
  ...newDraft("philosopher", "post", "2026-10-24"),
  title: "על הזמן",
  slug: "al-hazman",
  category: "פילוסופיה",
  ...over,
});

describe("client-safe copies of the schema stay equal to lib/schema.ts", () => {
  it("modes, types and providers", () => {
    expect([...ENTRY_MODES]).toEqual([...MODES]);
    expect([...ENTRY_TYPES]).toEqual([...TYPES]);
    expect([...COVER_PROVIDERS]).toEqual([...IMAGE_PROVIDERS]);
  });
  it("entryPath matches itemPath for every mode and type", () => {
    for (const mode of MODES) for (const type of TYPES) expect(entryPath({ mode, type, slug: "x" })).toBe(itemPath({ mode, type, slug: "x" }));
  });
});

describe("validation (the same rules on blur, on submit and on the server)", () => {
  it("a template draft with a title, slug and category is valid", () => {
    expect(validateDraft(draft())).toEqual({});
  });
  it("required title and category, slug format and uniqueness on create", () => {
    expect(validateField("title", draft({ title: "  " }))).toBeTruthy();
    expect(validateField("category", draft({ category: "" }))).toBeTruthy();
    expect(validateField("slug", draft({ slug: "Al Hazman" }))).toBeTruthy();
    expect(validateField("slug", draft({ slug: "-x" }))).toBeTruthy();
    expect(validateField("slug", draft(), { intent: "create", takenSlugs: ["al-hazman"] })).toBeTruthy();
    expect(validateField("slug", draft(), { intent: "edit", takenSlugs: ["al-hazman"] })).toBeUndefined();
  });
  it("series needs an order of 1 or more", () => {
    expect(validateField("seriesOrder", draft({ seriesSlug: "zman", seriesOrder: "" }))).toBeTruthy();
    expect(validateField("seriesOrder", draft({ seriesSlug: "zman", seriesOrder: "0" }))).toBeTruthy();
    expect(validateField("seriesOrder", draft({ seriesSlug: "zman", seriesOrder: "2" }))).toBeUndefined();
    expect(validateField("seriesSlug", draft({ seriesSlug: "Zman!" }))).toBeTruthy();
  });
  it("dates must be real days", () => {
    expect(validateField("publishedAt", draft({ publishedAt: "2026-02-30" }))).toBeTruthy();
    expect(validateField("publishedAt", draft({ publishedAt: "24/10/2026" }))).toBeTruthy();
    expect(validateField("publishedAt", draft({ publishedAt: "2026-10-24" }))).toBeUndefined();
  });
  it("a cover must come from /media and carry alt text", () => {
    expect(validateField("coverSrc", draft({ coverSrc: "https://evil.example/x.png" }))).toBeTruthy();
    expect(validateField("coverSrc", draft({ coverSrc: "/media/../secret.webp" }))).toBeTruthy();
    expect(validateField("coverSrc", draft({ coverSrc: "/media/al-hazman/cover.webp" }))).toBeUndefined();
    expect(validateField("coverAlt", draft({ coverSrc: "/media/al-hazman/cover.webp", coverAlt: "" }))).toBeTruthy();
    expect(validateField("coverAlt", draft({ coverSrc: "", coverAlt: "" }))).toBeUndefined();
  });
  it("type and mode must belong to the collection", () => {
    expect(validateField("type", draft({ type: "article" }), { types: ["post", "study"] })).toBeTruthy();
    expect(validateField("mode", draft(), { modes: ["developer"] })).toBeTruthy();
  });
});

describe("slugs", () => {
  it("transliterates Hebrew, drops niqqud and punctuation, and matches the slug rule", () => {
    expect(slugify("על הזמן")).toBe("al-hzmn");
    expect(slugify("שָׁלוֹם, עולם!")).toBe("shlvm-avlm");
    expect(slugify("Claude writes, Codex reviews")).toBe("claude-writes-codex-reviews");
    for (const t of ["על הזמן", "AI ו-הלכה: 2026", "   ", "———"]) {
      const s = suggestSlug(t, [], "2026-10-24");
      expect(s).toMatch(/^[a-z0-9][a-z0-9-]{0,80}$/);
    }
  });
  it("is unique against taken slugs and never empty", () => {
    expect(suggestSlug("על הזמן", ["al-hzmn"])).toBe("al-hzmn-2");
    expect(suggestSlug("", [], "2026-10-24")).toBe("entry-20261024");
  });
  it("long titles are cut on a word boundary", () => {
    const s = slugify("word ".repeat(40));
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("templates", () => {
  it("one template per type, headings only, no facts", () => {
    for (const t of TYPES) {
      expect(TEMPLATES[t].type).toBe(t);
      expect(outlineOf(TEMPLATES[t].body).length).toBeGreaterThan(0);
    }
    expect(newDraft("developer", "project").comments).toBe(false);
    expect(newDraft("philosopher", "article").abstract).not.toBe("");
  });
});

describe("tags, outline and word count", () => {
  it("tags split on commas, trimmed and de-duplicated", () => {
    expect(parseTags("ai, תלמוד ,ai,, ")).toEqual(["ai", "תלמוד"]);
  });
  it("outline lists ## and ### outside code fences", () => {
    const body = "## פרק א\ntext\n```\n## not a heading\n```\n### תת-פרק\n# h1 is the title";
    expect(outlineOf(body)).toEqual([
      { level: 2, text: "פרק א", line: 0 },
      { level: 3, text: "תת-פרק", line: 5 },
    ]);
    expect(wordCount("שלום עולם, hello")).toBe(3);
  });
});

describe("Markdown toolbar", () => {
  it("wraps the selection, or a placeholder", () => {
    expect(applyAction("abc", 1, 2, { kind: "wrap", before: "**", after: "**", placeholder: "x" }).text).toBe("a**b**c");
    expect(applyAction("abc", 3, 3, { kind: "wrap", before: "_", after: "_", placeholder: "x" }).text).toBe("abc_x_");
  });
  it("toggles a line prefix (a chapter heading) on every selected line", () => {
    const r = applyAction("one\ntwo", 0, 7, { kind: "line", prefix: "## " });
    expect(r.text).toBe("## one\n## two");
    expect(applyAction(r.text, 0, 0, { kind: "line", prefix: "## " }).text).toBe("one\n## two");
    expect(applyAction("### x", 0, 0, { kind: "line", prefix: "## " }).text).toBe("## x");
  });
});

describe("registry view", () => {
  it("every item collection resolves to one mode and its types; the others are not edited here", () => {
    for (const c of COLLECTIONS) {
      const e = toEntryCollection(c);
      if (c.source === "items") {
        expect(e?.mode).toBe(c.filter.mode);
        expect(e?.types.length).toBeGreaterThan(0);
        expect(resolveCollection(c.key).kind).toBe("items");
      } else expect(resolveCollection(c.key).kind).toBe("other");
    }
    expect(resolveCollection("nope").kind).toBe("unknown");
  });
});

describe("picker options come only from existing items", () => {
  const item = (over: Partial<Item>): Item =>
    ({ mode: "together", type: "post", title: "t", summary: "", category: "c", tags: [], lang: "he", status: "draft", publishedAt: "2026-01-01", comments: true, sample: false, slug: "s", body: "", ...over }) as Item;
  it("categories and series of the mode, all tags, taken slugs, next series order", () => {
    const o = editorOptions(
      [
        item({ slug: "a", category: "טכנולוגיה", tags: ["ai"], series: { slug: "yt", order: 1 }, title: "חלק א" }),
        item({ slug: "b", category: "הלכה", series: { slug: "yt", order: 2 } }),
        item({ slug: "c", mode: "developer", category: "כלים", tags: ["cli"] }),
      ],
      "together",
    );
    expect(o.categories).toEqual(["הלכה", "טכנולוגיה"]);
    expect(o.series).toEqual([{ slug: "yt", count: 2, nextOrder: 3, firstTitle: "חלק א" }]);
    expect(o.tags.sort()).toEqual(["ai"]); // this mode's tags only, never another mode's
    expect(o.takenSlugs).toEqual(["a", "b"]);
  });
  it("suggests the mode's registry tags when there is a registry, not tags from other modes", () => {
    const o = editorOptions([item({ slug: "a", tags: ["stray"] }), item({ slug: "c", mode: "developer", tags: ["cli"] })], "together", ["reg-one", "reg-two"]);
    expect(o.tags).toEqual(["reg-one", "reg-two"]);
  });
});
