import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A2 regression (r2 review, P1): a footnote or body link whose text is a long URL (the Ashkenazi article's
// iranicaonline link, the Song of Songs article's alhatorah links) has no break point, so its min-content width
// inflated the implicit `auto` grid tracks of .read and .read-layout: the page scrolled sideways by 93-282px at 375
// and by 86px at 1280, where the 14rem gloss column could not hold the URL. The containment is CSS, so this pins
// the three rules that stop it; tests/e2e/philosopher-stub.spec.ts checks the rendered page.
const css = readFileSync(path.join(__dirname, "../../src/styles/reading.css"), "utf8");
const rule = (selector: string) => {
  const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`);
  return css.match(re)?.[2] ?? "";
};

describe("reading.css contains long unbreakable text (A2)", () => {
  it("gives .read and .read-layout a track that contributes no min-content width", () => {
    expect(rule(".read")).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(rule(".read-layout")).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });

  it("lets the body, the glosses and the contents break a long URL (anywhere, which lowers min-content)", () => {
    const wrap = css.match(/\n([^{}\n]*)\{\s*overflow-wrap:\s*anywhere;?\s*\}/)?.[1] ?? "";
    for (const sel of [".read-body", ".read-glosses", ".read-contents", ".read-abstract"]) expect(wrap).toContain(sel);
  });

  it("lets the gloss and main columns shrink inside their tracks", () => {
    expect(rule(".read-glosses")).toMatch(/min-inline-size:\s*0/);
    expect(rule(".read-main")).toMatch(/min-inline-size:\s*0/);
  });
});
