#!/usr/bin/env node
// Vercel's Ignored Build Step (web/vercel.json): exit 0 skips the build, exit 1 builds.
// Skips only when every file changed since this branch's last successful deployment is on the list below.
// Any doubt (first deployment of a branch, a commit missing from the shallow clone) builds.
import { spawnSync } from "node:child_process";

const prev = process.env.VERCEL_GIT_PREVIOUS_SHA;
const head = process.env.VERCEL_GIT_COMMIT_SHA || "HEAD";
if (!prev) process.exit(1);

const diff = spawnSync("git", ["diff", "--name-only", "--no-renames", `${prev}..${head}`], { encoding: "utf8" });
if (diff.status !== 0) process.exit(1);

// Paths outside web/ that never reach the deployed site. voice/ and content/ are left out: the admin reads them.
const NO_BUILD = [
  /^content-runs\//,
  /^docs\//,
  /^design\//,
  /^tests\//,
  /^\.github\//,
  /^\.githooks\//,
  /^\.claude\//,
  /^\.drive\//,
  /^(AGENTS|CLAUDE|DESIGN|README)\.md$/,
  /^(release\.json|rollback\.sh|\.gitignore)$/,
];
const files = diff.stdout.split("\n").filter(Boolean);
process.exit(files.every((f) => NO_BUILD.some((re) => re.test(f))) ? 0 : 1);
