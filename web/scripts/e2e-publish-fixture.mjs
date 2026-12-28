// Test fixture for the Playwright STUB server only: in a scratch copy of the content, flip the E2E_PUBLISHED items
// (tests/e2e/published.ts) from draft to published. Refuses to touch the real content folder.
//   node scripts/e2e-publish-fixture.mjs <scratch-content-dir> <mode>/<slug> [...]
import fs from "node:fs";
import path from "node:path";

const [dir, ...items] = process.argv.slice(2);
const real = path.resolve(process.cwd(), "content");
if (!dir || path.resolve(dir) === real) {
  console.error("e2e-publish-fixture: pass a scratch content dir (never ./content)");
  process.exit(2);
}
for (const key of items) {
  const file = path.join(dir, "items", `${key}.md`);
  const src = fs.readFileSync(file, "utf8");
  const out = src.replace(/^status: "?draft"?\s*$/m, 'status: "published"');
  // R6 G12: the content ships published, so an item that is already published is fine as it is.
  if (out === src && !/^status: "?published"?\s*$/m.test(src)) {
    console.error(`e2e-publish-fixture: ${key} has no draft or published status line`);
    process.exit(1);
  }
  fs.writeFileSync(file, out);
}
console.log(`e2e-publish-fixture: published ${items.join(", ")} in ${dir}`);
