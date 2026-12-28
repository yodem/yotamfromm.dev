// The judge of the pull request job (tests/e2e/check-short-set.mjs), fed with what Playwright itself lists for the
// short set. No browser and no server: every listed test counts as passed.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

type Suite = { title: string; specs?: { file: string; tests: { status: string }[] }[]; suites?: Suite[] };
type Report = { suites: Suite[]; errors?: unknown[] };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "short-set-"));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

function listed(content: string): Report {
  const out = execFileSync("npx", ["playwright", "test", "--list", "--reporter=json"], {
    env: { ...process.env, E2E_SHORT: "1", CONTENT_DIR: content, PLAYWRIGHT_JSON_OUTPUT_NAME: "" },
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const report = JSON.parse(out) as Report;
  const pass = (s: Suite) => {
    for (const spec of s.specs ?? []) for (const t of spec.tests) t.status = "expected";
    s.suites?.forEach(pass);
  };
  report.suites.forEach(pass);
  return report;
}

function judge(report: Report, content: string) {
  const file = path.join(tmp, "report.json");
  fs.writeFileSync(file, JSON.stringify(report));
  const r = spawnSync("node", ["tests/e2e/check-short-set.mjs", file], { env: { ...process.env, CONTENT_DIR: content }, encoding: "utf8" });
  return { code: r.status, text: r.stdout + r.stderr };
}

describe("the judge of the short browser set", () => {
  const real = path.join(process.cwd(), "content");

  it("is green when one item is unpublished and there is one route less to test", () => {
    const content = path.join(tmp, "content");
    fs.cpSync(real, content, { recursive: true });
    const dir = path.join(content, "items", "developer");
    const published = fs.readdirSync(dir).filter((f) => /^status: published$/m.test(fs.readFileSync(path.join(dir, f), "utf8")));
    const file = path.join(dir, published[0]);
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^status: published$/m, "status: draft"));
    const report = listed(content);
    expect(JSON.stringify(report).length).toBeLessThan(JSON.stringify(listed(real)).length);
    const r = judge(report, content);
    expect(r.text).not.toMatch(/fewer/);
    expect(r.code, r.text).toBe(0);
  }, 180_000);

  it.each(["smoke.spec.ts", "matrix.spec.ts", "r14-drawer.spec.ts", "developer-reading.spec.ts"])("is red, with both numbers, when %s did not run", (gone) => {
    const report = listed(real);
    const drop = (s: Suite) => {
      s.specs = s.specs?.filter((x) => x.file !== gone);
      s.suites?.forEach(drop);
    };
    report.suites.forEach(drop);
    const r = judge(report, real);
    expect(r.code, r.text).toBe(1);
    expect(r.text).toMatch(/fewer[^\n]*: \d+ passed, \d+ wanted/);
  }, 180_000);
});
