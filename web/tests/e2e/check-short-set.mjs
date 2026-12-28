// Fails the pull request job when the short browser set did not fully run: a project missing, fewer passes than
// wanted, a skip that is neither listed nor right for the content, or a run that was stopped (no report, or tests not
// run). Wanted are two numbers per project: the tests made from the content (from-content.ts, counted here from the
// same content) and the fixed minimum of short-set.json for the tests that do not depend on it.
// Usage (in web/): node tests/e2e/check-short-set.mjs <Playwright JSON report>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const { minimum, allowedSkips } = JSON.parse(fs.readFileSync(new URL("./short-set.json", import.meta.url), "utf8"));
const report = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

// The content code is TypeScript with path aliases: bundle it where its packages still resolve, then import it.
const bundle = path.resolve("node_modules/.cache/short-set/from-content.mjs");
await build({ entryPoints: ["tests/e2e/from-content.ts"], outfile: bundle, bundle: true, packages: "external", platform: "node", format: "esm", logLevel: "warning" });
const { contentCounts, contentSkips, namedTitles } = await import(pathToFileURL(bundle).href);
const counts = contentCounts();
const rightSkips = contentSkips();

const fromContent = (project, file, titles, title) =>
  project === "bare"
    ? (file === "smoke.spec.ts" && titles.includes("every public route")) || (file === "developer-reading.spec.ts" && namedTitles.includes(title))
    : file === "matrix.spec.ts";
const passed = {};
const problems = (report.errors ?? []).map((e) => `run error: ${String(e.message).split("\n")[0]}`);

(function walk(suite, titles) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const name = `[${t.projectName}] ${spec.file} › ${spec.title}`;
      const n = (passed[t.projectName] ??= { content: 0, fixed: 0 });
      const part = fromContent(t.projectName, spec.file, titles, spec.title) ? "content" : "fixed";
      const nothingToOpen = t.annotations?.some((a) => a.type === "skip" && rightSkips.includes(a.description));
      if (t.status === "expected" || (t.status === "skipped" && nothingToOpen)) n[part] += 1;
      else if (t.status !== "skipped") problems.push(`${t.status}: ${name}`);
      else if (!allowedSkips.includes(name)) problems.push(`skipped or not run: ${name}`);
    }
  }
  for (const child of suite.suites ?? []) walk(child, [...titles, child.title]);
})({ suites: report.suites }, []);

for (const [project, min] of Object.entries(minimum)) {
  const n = passed[project] ?? { content: 0, fixed: 0 };
  for (const [what, got, wanted] of [["fixed tests", n.fixed, min], ["tests from the content", n.content, counts[project]]]) {
    console.log(`${project}, ${what}: ${got} passed, ${wanted} wanted`);
    if (got < wanted) problems.push(`project ${project}, fewer ${what}: ${got} passed, ${wanted} wanted`);
  }
}
for (const p of problems) console.error(p);
process.exit(problems.length ? 1 : 0);
