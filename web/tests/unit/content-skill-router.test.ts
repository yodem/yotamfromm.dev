import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const text = readFileSync(path.resolve(__dirname, "../../../.claude/skills/content/SKILL.md"), "utf8");
const lines = text.split("\n");
const run = text.slice(text.indexOf("## How to run"), text.indexOf("## Overview"));
const steps = run.split("\n").filter((l) => /^\d\. /.test(l));

describe("/content router", () => {
  it("has five routing steps in the fixed order", () => {
    expect(steps).toHaveLength(5);
    expect(steps[0]).toMatch(/^1\. If the first word .* a phase in the table/);
    expect(steps[1]).toMatch(/^2\. No arguments at all/);
    expect(steps[2]).toMatch(/^3\. The arguments are a single bare word/);
    expect(steps[3]).toMatch(/^4\. Anything else/);
    expect(steps[4]).toMatch(/^5\. Open exactly one file with the Read tool/);
  });
  it("step 1 names the table and wins over the rules below", () => {
    expect(steps[0]).toContain("table");
    expect(steps[0]).toContain("wins over every rule below");
  });
  it("step 3 is a single bare word that prints the table and stops", () => {
    expect(steps[2]).toContain("single bare word");
    expect(steps[2]).toContain("print the table and stop");
  });
  it("step 4 infers when the first word is not a phase", () => {
    expect(steps[3]).toContain("first word is not a phase");
  });
  it("stays under 150 lines with ## Phases in the first 60", () => {
    expect(lines.length).toBeLessThan(150);
    expect(lines.findIndex((l) => l === "## Phases")).toBeLessThan(60);
  });
});
