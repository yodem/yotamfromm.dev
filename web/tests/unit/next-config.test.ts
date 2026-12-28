// next.config.ts requests from Phases 2-3: real 403s on admin pages, and content/items traced into every serverless
// route that reads it at request time (else comments 404 and the weekly digest is silently empty on Vercel).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const src = fs.readFileSync(path.resolve(__dirname, "../../next.config.ts"), "utf8");

describe("next.config.ts", () => {
  it("enables experimental.authInterrupts (forbidden() → HTTP 403)", () => {
    expect(src).toMatch(/authInterrupts:\s*true/);
  });
  it.each(["/api/comments", "/api/cron/digest", "/api/cron/indexing", "/api/admin/newsletter", "/api/admin/items", "/admin/newsletter", "/admin/content"])(
    "traces ./content/items/** for %s",
    (route) => {
      // content/items first; a route may trace more files after it (/api/admin/items also needs safety-patterns.txt)
      expect(src).toMatch(new RegExp(`"${route.replace(/\//g, "\\/")}":\\s*\\["\\./content/items/\\*\\*"[,\\]]`));
    },
  );
  it.each(["/api/admin/items", "/api/admin/entries", "/api/admin/topics", "/api/admin/topics/[id]", "/api/admin/media"])("traces the safety patterns for %s (without them every save is refused)", (route) => {
    const at = src.indexOf(`"${route}": [`);
    expect(at).toBeGreaterThan(-1);
    expect(src.slice(at, src.indexOf("]", at + route.length + 3))).toContain("./scripts/safety-patterns.txt");
  });
  it("traces ./content/how-i-work.json for /api/cron/indexing (loadHowIWork reads it)", () => {
    expect(src).toMatch(/"\/api\/cron\/indexing":\s*\[[^\]]*"\.\/content\/how-i-work\.json"[,\]]/);
  });
});
