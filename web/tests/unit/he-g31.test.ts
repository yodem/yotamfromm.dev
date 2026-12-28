// G31: the post type is "פוסט" and the section "בלוג"; the word "רשומ" appears in no UI copy.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const walk = (d: string): string[] =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

describe("G31 no 'רשומ' in UI copy", () => {
  it("messages/he.json has none", () => {
    expect(fs.readFileSync(path.join(root, "messages/he.json"), "utf8")).not.toMatch(/רשומ/);
  });
  it("no source string outside comments has it", () => {
    const bad: string[] = [];
    for (const f of walk(path.join(root, "src")).filter((p) => /\.(tsx?|json)$/.test(p))) {
      fs.readFileSync(f, "utf8")
        .split("\n")
        .forEach((l, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
          if (/רשומ/.test(l)) bad.push(`${path.relative(root, f)}:${i + 1}`);
        });
    }
    expect(bad).toEqual([]);
  });
});
