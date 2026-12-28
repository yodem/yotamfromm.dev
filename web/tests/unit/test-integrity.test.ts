import { spawnSync } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";

const repoRoot = path.resolve(__dirname, "../../..");

it("test-integrity fixture tests pass", () => {
  const r = spawnSync("python3", ["-m", "unittest", "discover", "-s", "scripts/tests"], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 240_000,
  });
  expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
}, 300_000);
