import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const script = path.join(process.cwd(), "scripts", "check-tokens.mjs");
// Same lookup as the script: web/DESIGN.md first, then the repo root's.
const design = [path.join(process.cwd(), "DESIGN.md"), path.join(process.cwd(), "..", "DESIGN.md")].find((p) => fs.existsSync(p))!;
const tokens = path.join(process.cwd(), "src", "styles", "tokens.css");
const dirs: string[] = [];

// A scratch web/ folder: the real DESIGN.md and tokens.css, plus whatever extra files the case needs.
function scratch(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "check-tokens-"));
  dirs.push(root);
  fs.copyFileSync(design, path.join(root, "DESIGN.md"));
  fs.mkdirSync(path.join(root, "src", "styles"), { recursive: true });
  fs.copyFileSync(tokens, path.join(root, "src", "styles", "tokens.css"));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}
const run = (root: string) => spawnSync("node", [script, root], { encoding: "utf8" });
afterAll(() => dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

describe("check-tokens", () => {
  it("passes on tokens only", () => {
    const r = run(scratch({ "src/app/ok.css": ".a { padding: var(--sp-4); inline-size: 50%; color: var(--text); transition: transform var(--dur-hover) var(--ease); }\n" }));
    expect(r.status).toBe(0);
  });

  it("fails with file:line on a colour literal", () => {
    const r = run(scratch({ "src/app/bad.css": ".a { margin: 0; }\n.b { color: #ff0000; }\n" }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("src/app/bad.css:2: literal colour #ff0000");
  });

  it("fails on a length literal", () => {
    const r = run(scratch({ "src/app/bad.css": ".a { padding: 13px; }\n" }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("bad.css:1: literal length/duration 13px");
  });

  it("fails on a duration literal and on a token that does not exist", () => {
    const r = run(scratch({ "src/app/bad.css": ".a { transition: transform 300ms; }\n.b { color: var(--nope); }\n" }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("bad.css:1: literal length/duration 300ms");
    expect(r.stderr).toContain("bad.css:2: unknown token --nope");
  });

  it("fails on an undocumented breakpoint", () => {
    const r = run(scratch({ "src/app/bad.css": "@media (min-width: 41rem) { .a { margin: 0; } }\n" }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("undocumented breakpoint 41rem");
  });

  it("fails on an inline style literal in a .tsx file", () => {
    const r = run(scratch({ "src/components/Bad.tsx": 'export const A = () => <p style={{ color: "red", marginInlineStart: "12px" }}>x</p>;\n' }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("Bad.tsx:1: inline style literal");
  });

  it("fails when tokens.css drifts from DESIGN.md", () => {
    const root = scratch({});
    const f = path.join(root, "src", "styles", "tokens.css");
    // Change the first --accent value, whatever DESIGN.md currently sets it to, so the case never goes stale.
    const before = fs.readFileSync(f, "utf8");
    const after = before.replace(/--accent: #([0-9A-Fa-f]{6})/, (_, hex: string) => `--accent: #${hex.slice(0, 5)}${hex[5] === "0" ? "1" : "0"}`);
    expect(after).not.toBe(before);
    fs.writeFileSync(f, after);
    const r = run(root);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("tokens.css:1: does not contain DESIGN.md's css block verbatim");
  });

  it("passes on the real app source", () => {
    const r = spawnSync("node", [script], { encoding: "utf8" });
    expect(r.stderr).toBe("");
    expect(r.status).toBe(0);
  });
});
