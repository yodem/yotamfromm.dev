// A2 (axe "empty-table-header"): every GFM table in content/items/** has a non-empty text in every header cell,
// so the rendered <th> always names its column. Regression for /developer/blog/design-ab-trove/, whose results
// table opened with an empty corner cell.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const itemsDir = path.join(process.cwd(), "content", "items");
const files = fs.existsSync(itemsDir)
  ? fs.readdirSync(itemsDir, { recursive: true }).map(String).filter((f) => f.endsWith(".md"))
  : [];
const cells = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const isDelimiter = (row: string) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(row);

// The header rows of every table: a row directly followed by a delimiter row (| --- | --- |).
function emptyHeaderCells(md: string): string[] {
  const lines = md.split("\n");
  const bad: string[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (lines[i].includes("|") && isDelimiter(lines[i + 1]) && cells(lines[i]).some((c) => c === "")) bad.push(lines[i]);
  }
  return bad;
}

describe("content tables", () => {
  it("the detector finds an empty corner cell and passes a named one", () => {
    expect(emptyHeaderCells("| | a | b |\n|---|---|---|\n| x | 1 | 2 |")).toHaveLength(1);
    expect(emptyHeaderCells("| מדד | a | b |\n|---|---|---|\n| x | 1 | 2 |")).toHaveLength(0);
  });

  it("no table in content/items has an empty header cell", () => {
    const bad = files.flatMap((f) => emptyHeaderCells(fs.readFileSync(path.join(itemsDir, f), "utf8")).map((r) => `${f}: ${r}`));
    expect(bad).toEqual([]);
  });
});
