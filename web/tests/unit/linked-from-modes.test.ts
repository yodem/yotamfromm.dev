// Review fix: "linked from" renders on every mode's item page (developer DevReadPage, ItemPage, philosopher Reader,
// together TogetherPost). The running-site check for a page with an inbound link is scripts/smoke-site-data.sh.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const src = (f: string) => fs.readFileSync(path.resolve(__dirname, "../../src/components", f), "utf8");
describe("LinkedFrom on every mode's item page", () => {
  for (const f of ["developer/read/DevReadPage.tsx", "philosopher/Reader.tsx", "together/TogetherPost.tsx"]) {
    it(f, () => {
      const s = src(f);
      expect(s).toMatch(/import \{ LinkedFrom \} from "@\/components\/ItemPage"/);
      expect(s).toMatch(/<LinkedFrom item=\{item\} locale=\{[^}]+\} \/>/);
    });
  }
});
