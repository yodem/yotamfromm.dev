// Hebrew-aware normalisation for search (Review Focus 1): niqqud and cantillation, final letters, attached
// prefixes, partial words, and highlight ranges that point back into the ORIGINAL (pointed) text.
import { describe, expect, it } from "vitest";
import {
  foldFinals,
  matchToken,
  normalize,
  normalizeWithMap,
  prefixVariants,
  stripMarks,
  tokenize,
} from "@/lib/search/normalize";

const EPIGRAPH = "טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ כִּי יְרֵא אֱלֹהִים יֵצֵא אֶת כֻּלָּם.";

describe("stripMarks", () => {
  it("removes niqqud", () => expect(stripMarks("בְּרֵאשִׁית")).toBe("בראשית"));
  it("removes cantillation (te'amim)", () => expect(stripMarks("בְּרֵאשִׁ֖ית בָּרָ֣א")).toBe("בראשית ברא"));
  it("removes meteg, shin and sin dots, rafe and qamats qatan", () =>
    expect(stripMarks("שֽׂמֿחׇ")).toBe("שמח"));
  it("decomposes presentation forms (U+FB2A shin with dot, U+FB4B vav holam)", () =>
    expect(stripMarks("שׁלום וֹ")).toBe("שלום ו"));
  it("leaves unpointed text alone", () => expect(stripMarks("יהדוטכנולוגיה")).toBe("יהדוטכנולוגיה"));
});

describe("foldFinals", () => {
  it("folds every final letter", () => expect(foldFinals("ךםןףץ")).toBe("כמנפצ"));
  it("folds inside a word too (a final typed mid-query)", () => expect(foldFinals("שםלום")).toBe("שמלומ"));
});

describe("normalize", () => {
  it("strips, folds and lowercases", () => expect(normalize("Claude וְהַקּוֹד שָׁלוֹם")).toBe("claude והקוד שלומ"));
  it("treats maqaf, sof pasuq and paseq as word breaks", () => expect(normalize("אִם־לְעֵת׃ זֹאת׀ כָּזֹאת")).toBe("אמ לעת זאת כזאת"));
  it("drops geresh and gershayim inside abbreviations", () => {
    expect(normalize('שד"ל')).toBe("שדל");
    expect(normalize("שד״ל")).toBe("שדל");
    expect(normalize("ר׳ יוסף")).toBe("ר יוספ");
    expect(normalize("ר’ יוסף")).toBe("ר יוספ");
    expect(normalize("רמב\"ם")).toBe(normalize("רמב״ם"));
  });
  it("collapses punctuation and whitespace", () => expect(normalize("  שלום,   עולם!  ")).toBe("שלומ עולמ"));
  it("normalises the pointed epigraph to its plain letters", () =>
    expect(normalize(EPIGRAPH)).toBe("טוב אשר תאחז בזה וגמ מזה אל תנח את ידכ כי ירא אלהימ יצא את כלמ"));
});

describe("normalizeWithMap", () => {
  it("maps every normalised character back to its original offset", () => {
    const src = "בָּזֶה";
    const { norm, map } = normalizeWithMap(src);
    expect(norm).toBe("בזה");
    expect(map.slice(0, 3).map((i) => src[i])).toEqual(["ב", "ז", "ה"]);
  });
});

describe("tokenize", () => {
  it("gives original-text offsets, so slicing the source returns the pointed word", () => {
    const toks = tokenize(EPIGRAPH);
    const t = toks.find((x) => x.norm === "תאחז")!;
    expect(EPIGRAPH.slice(t.start, t.end)).toBe("תֶּאֱחֹז");
    const last = toks.find((x) => x.norm === "כלמ")!;
    expect(EPIGRAPH.slice(last.start, last.end)).toBe("כֻּלָּם");
  });
  it("keeps Latin and digits as tokens", () =>
    expect(tokenize("MCP ב-2025").map((t) => t.norm)).toEqual(["mcp", "ב", "2025"]));
});

describe("prefixVariants", () => {
  it("strips one attached prefix", () => {
    expect(prefixVariants("והתורה")).toContain("התורה");
    expect(prefixVariants("בבית")).toContain("בית");
    expect(prefixVariants("לתורה")).toContain("תורה");
    expect(prefixVariants("מהבית")).toContain("בית");
    expect(prefixVariants("כשהיה")).toContain("היה");
  });
  it("strips combinations like וה, של, מה, וכש", () => {
    expect(prefixVariants("והתורה")).toContain("תורה");
    expect(prefixVariants("שלתורה")).toContain("תורה");
    expect(prefixVariants("מהתורה")).toContain("תורה");
    expect(prefixVariants("וכשהתורה")).toContain("תורה");
  });
  it("always keeps the full token first and never leaves a stem under two letters", () => {
    const v = prefixVariants("משה");
    expect(v[0]).toBe("משה");
    expect(v.every((x) => x.length >= 2)).toBe(true);
    expect(prefixVariants("בה")).toEqual(["בה"]);
  });
  it("does not strip from non-Hebrew tokens", () => expect(prefixVariants("hello")).toEqual(["hello"]));
});

describe("matchToken", () => {
  it("exact beats prefix beats stripped", () => {
    const exact = matchToken("תורה", "תורה");
    const partial = matchToken("תור", "תורה");
    const stripped = matchToken("תורה", "והתורה");
    expect(exact).toBeGreaterThan(partial);
    expect(partial).toBeGreaterThan(stripped);
    expect(stripped).toBeGreaterThan(0);
  });
  it("matches a prefixed query against a bare document word", () => expect(matchToken("והתורה", "תורה")).toBeGreaterThan(0));
  it("matches across different prefixes (בבית ↔ לבית)", () => expect(matchToken("בבית", "לבית")).toBeGreaterThan(0));
  it("finds partial words (קבל → קבלה)", () => expect(matchToken("קבל", "קבלה")).toBeGreaterThan(0));
  it("a final letter typed mid-word still matches", () => expect(matchToken(normalize("שלום"), normalize("שלומות"))).toBeGreaterThan(0));
  it("a one-letter query matches only exactly", () => {
    expect(matchToken("ב", "בית")).toBe(0);
    expect(matchToken("ב", "ב")).toBeGreaterThan(0);
  });
  it("does not match unrelated words", () => expect(matchToken("תורה", "תפילה")).toBe(0));
});

// Phase 2 review, MEDIUM: the offset map broke on astral (non-BMP) characters. A letter outside the BMP is two
// UTF-16 code units in `norm` but got one map entry, so every later offset (and every highlight) shifted, and a
// token ending in one was cut in the middle of its surrogate pair.
describe("normalizeWithMap / tokenize with astral characters (regression)", () => {
  const GOTHIC = "\u{10330}\u{10331}"; // two Gothic letters, \p{L}, each a surrogate pair, no NFKD decomposition
  it("keeps one map entry per UTF-16 unit of norm", () => {
    const src = `${GOTHIC} שָׁלוֹם 😀 תּוֹרָה`;
    const { norm, map } = normalizeWithMap(src);
    expect(map.length).toBe(norm.length + 1);
    expect(map[norm.length]).toBe(src.length);
  });
  it("token offsets point at the words as written, after and at an astral word", () => {
    const src = `${GOTHIC} שָׁלוֹם 😀 תּוֹרָה`;
    const words = tokenize(src).map((t) => src.slice(t.start, t.end));
    expect(words).toEqual([GOTHIC, "שָׁלוֹם", "תּוֹרָה"]);
  });
  it("an astral letter at the very end is not split", () => {
    const src = `תורה ${GOTHIC}`;
    const last = tokenize(src).at(-1)!;
    expect(src.slice(last.start, last.end)).toBe(GOTHIC);
  });
});
