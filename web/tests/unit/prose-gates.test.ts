// The two gates of the r11 developer rewrite: prose-shape (paragraphs, not a stack of blocks) and numbers-trace (a
// rewrite may drop a number, never invent one). The real corpus must keep passing both.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { proseShape } from "../../scripts/content/prose-shape.mjs";
import { numbersOf, untraced } from "../../scripts/content/numbers-trace.mjs";

const FRONT = "---\nmode: developer\n---\n";
const para = (n: number) => Array.from({ length: n }, (_, i) => `פסקה ${i + 1}: בניתי כלי קטן שקורא קבצים ושולח אותם למודל שפה, ואז בדקתי מה חזר ממנו.`).join("\n\n");

describe("prose-shape", () => {
  it("passes plain paragraphs and ignores fenced code", () => {
    const r = proseShape(FRONT + para(5) + "\n\n```\n- not a list\n## not a heading\n```\n");
    expect(r.fails).toEqual([]);
    expect(r.pass).toBe(true);
  });
  it("fails a stack of blocks: lists, bold labels, dashes, filler", () => {
    const md = FRONT + "## א\n## ב\n## ג\n## ד\n## ה\n" + "- x\n".repeat(6) + "**מה:** משהו\n" + para(4) + "\nחשוב לציין — זה.\n";
    const r = proseShape(md);
    expect(r.pass).toBe(false);
    expect(r.fails.join(" ")).toMatch(/headings 5/);
    expect(r.fails.join(" ")).toMatch(/listItems 6/);
    expect(r.fails.join(" ")).toMatch(/boldLabels 1/);
    expect(r.fails.join(" ")).toMatch(/dashes 1/);
    expect(r.banned).toContain("חשוב לציין");
  });
  it("fails a body with too few paragraphs", () => {
    expect(proseShape(FRONT + para(2)).fails.join(" ")).toMatch(/paragraphs 2 < 4/);
  });
  // r12: English developer pages teach with steps, quotes and more sections, and have a length band (R-DW-09)
  const EN = "---\nmode: developer\nlang: en\n---\n";
  const enPara = (n: number) => Array.from({ length: n }, (_, i) => `Paragraph ${i + 1}: I ran the same four bugs through three setups one evening, timed every run and kept the hidden tests sealed until the end.`).join("\n\n");
  it("English pages: allow 10 headings and a few quotes, and pass inside the length band", () => {
    const md = EN + Array.from({ length: 10 }, (_, i) => `## Part ${i + 1}\n\n${enPara(5)}`).join("\n\n") + "\n\n> The rule I wrote down before the runs.\n";
    const r = proseShape(md);
    expect(r.fails).toEqual([]);
  });
  it("English limits apply whether lang is quoted or not (review r12 round 2)", () => {
    const body = enPara(150);
    for (const front of ["---\nlang: en\n---\n", '---\nlang: "en"\n---\n', "---\nlang: 'en' # English\n---\n", "---\r\nlang: en\r\n---\r\n"]) {
      expect(proseShape(front + body).fails.join(" "), JSON.stringify(front)).toMatch(/proseWords \d+ > 3000/);
    }
  });
  it("English pages: fail outside 1,200 to 3,000 prose words and on English AI tells", () => {
    expect(proseShape(EN + enPara(20)).fails.join(" ")).toMatch(/proseWords \d+ < 1200/);
    expect(proseShape(EN + enPara(150)).fails.join(" ")).toMatch(/proseWords \d+ > 3000/);
    const r = proseShape(EN + enPara(60) + "\n\nLet's delve into this seamless, robust game-changer.\n");
    expect(r.banned).toEqual(expect.arrayContaining(["delve", "seamless", "robust", "game-changer"]));
  });
});

describe("numbers-trace", () => {
  it("treats 1,090 and 1090 as one number and a trailing full stop as punctuation", () => {
    expect(numbersOf("1,090 שורות ו-41 בדיקות.")).toEqual(["1090", "41"]);
  });
  it("reports only numbers that no reference has; fenced code is exempt, inline code is not", () => {
    const md = FRONT + "עברו 41 בדיקות ו-999 נכשלו, בפורט `4000`.\n\n```\nexit 7\n```\n";
    expect(untraced(md, ["41 בדיקות עברו"])).toEqual(["999", "4000"]);
  });
  it("reads k and M shorthand in a reference as the full number, ranges included (r12)", () => {
    const refs = ["about 700k tokens per run; 103-113k at intake; 1.2M in all; 105k → 920k"];
    expect(untraced(FRONT + "It spent 700,000, then 103,000 to 113,000, 1,200,000 in all, and 920,000.\n", refs)).toEqual([]);
    expect(untraced(FRONT + "It spent 701,000.\n", refs)).toEqual(["701000"]);
  });
});

describe("the developer corpus", () => {
  const dir = path.join(process.cwd(), "content", "items", "developer");
  // hebrew-book-producer is Yotam's own hand-edited draft, outside the rewrite
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "hebrew-book-producer.md");
  it("has items to check", () => expect(files.length).toBeGreaterThan(10));
  for (const f of files) {
    it(`${f} is prose`, () => {
      const r = proseShape(fs.readFileSync(path.join(dir, f), "utf8"));
      expect(r.fails, f).toEqual([]);
    });
  }
  // r12: a writer leaves "[NEEDS REVIEW: ...]" where only Yotam can answer; such a line never ships on a published item
  it("no published developer item or How I work page carries a NEEDS REVIEW marker", () => {
    const how = path.join(process.cwd(), "content", "how-i-work");
    const pages = [
      ...fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => path.join(dir, f)),
      ...fs.readdirSync(how).filter((f) => f.endsWith(".md")).map((f) => path.join(how, f)),
    ];
    const marked = pages.filter((p) => {
      const t = fs.readFileSync(p, "utf8");
      // a marker named inside code (`[NEEDS REVIEW]`, or a fenced block) describes the feature; it is not a marker
      const prose = t.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
      return !/^status:\s*draft\s*$/m.test(t) && /\[NEEDS REVIEW/i.test(prose);
    });
    expect(marked.map((p) => path.basename(p))).toEqual([]);
  });
});
