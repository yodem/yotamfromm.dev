// The `gate` job of .github/workflows/ci.yml: run its own script against made-up job results.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const ci = readFileSync(path.resolve(__dirname, "../../../.github/workflows/ci.yml"), "utf8");
const jobsText = ci.slice(ci.indexOf("\njobs:\n"));
const others = [...jobsText.matchAll(/^  ([\w-]+):$/gm)].map((m) => m[1]).filter((j) => j !== "gate");
const gate = jobsText.slice(jobsText.indexOf("\n  gate:\n"));
const script = gate.slice(gate.indexOf("        run: |\n") + "        run: |\n".length).replace(/^ {10}/gm, "");

const onlyOnPr = ["test-integrity-label", "test-integrity-list", "test-integrity", "e2e"];

function run(event: string, action: string, results: Record<string, string | undefined>) {
  const needs = Object.fromEntries(others.flatMap((j) => {
    const result = j in results ? results[j] : "success";
    return result ? [[j, { result }]] : [];
  }));
  return spawnSync("bash", ["-euo", "pipefail", "-c", script], {
    encoding: "utf8",
    env: { ...process.env, EVENT: event, ACTION: action, NEEDS: JSON.stringify(needs) },
  });
}

const skipped = (jobs: string[]) => Object.fromEntries(jobs.map((j) => [j, "skipped"]));

describe("ci gate job", () => {
  it("needs every other job and runs even when one of them failed", () => {
    const needs = /\n    needs: \[([^\]]+)\]/.exec(gate)![1].split(",").map((s) => s.trim());
    expect(needs.sort()).toEqual([...others].sort());
    expect(/\n    if: always\(\)\n/.test(gate)).toBe(true);
    const listed = /JOBS = \[([^\]]+)\]/.exec(script)![1].split(",").map((s) => s.trim().replace(/"/g, ""));
    expect(listed.sort()).toEqual([...others].sort());
  });

  it.each([
    ["push", "", [...onlyOnPr, "e2e-full"]],
    ["workflow_dispatch", "", onlyOnPr],
    ["pull_request", "opened", ["test-integrity-label", "e2e-full"]],
    ["pull_request", "labeled", ["test-integrity-label", "e2e-full"]],
    ["pull_request", "synchronize", ["e2e-full"]],
  ])("is green on %s %s with only the jobs that never run there skipped", (event, action, jobs) => {
    expect(run(event, action, skipped(jobs)).status).toBe(0);
  });

  it.each([
    ["failed", "failure"],
    ["stopped", "cancelled"],
    ["missing", undefined],
    ["skipped without being on the list", "skipped"],
  ])("is red when a job is %s, and names it", (_name, result) => {
    const out = run("pull_request", "synchronize", { "e2e-full": "skipped", e2e: result });
    expect(out.status).toBe(1);
    expect(out.stdout).toContain("gate: e2e:");
  });

  it("is red on a skip for an event it does not know", () => {
    expect(run("schedule", "", { "e2e-full": "skipped" }).status).toBe(1);
  });
});
