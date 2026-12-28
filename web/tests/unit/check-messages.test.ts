import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const script = path.join(process.cwd(), "scripts", "check-messages.mjs");
function run(en: object | null, he: object | null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "msgs-"));
  if (en) fs.writeFileSync(path.join(dir, "en.json"), JSON.stringify(en));
  if (he) fs.writeFileSync(path.join(dir, "he.json"), JSON.stringify(he));
  const r = spawnSync("node", [script, dir], { encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true });
  return r;
}

describe("check-messages.mjs", () => {
  it("exits 1 when a key is missing in he.json", () => {
    const r = run({ a: { b: "x", c: "y" } }, { a: { b: "x" } });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("missing in he.json: a.c");
  });
  it("exits 1 when a key is missing in en.json", () => {
    expect(run({ a: "x" }, { a: "x", b: "y" }).status).toBe(1);
  });
  it("exits 0 when both match", () => {
    expect(run({ a: { b: "x" } }, { a: { b: "y" } }).status).toBe(0);
  });
  it("exits 0 with he.json alone (Hebrew only), 1 without it", () => {
    expect(run(null, { a: "x" }).status).toBe(0);
    expect(run({ a: "x" }, null).status).toBe(1);
  });
  it("exits 0 on the real message files", () => {
    expect(spawnSync("node", [script], { encoding: "utf8" }).status).toBe(0);
  });
});
