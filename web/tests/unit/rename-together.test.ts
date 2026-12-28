// R3: the middle mode "between" became "together". Old URLs redirect permanently, and stored comments and view
// counts keyed by the old mode move to the new one when the store starts (idempotent).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createSqlStore } from "../../src/lib/comments/store";
import { createViewStore } from "../../src/lib/views/store";
import { DEVELOPER_TAG_REDIRECTS, LEGACY_REDIRECTS, MERGED_TAG_REDIRECTS } from "../../src/lib/redirects";
import { MODES } from "../../src/lib/schema";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

describe("the mode is together", () => {
  it("MODES has together and no between", () => {
    expect(MODES).toContain("together");
    expect(MODES as readonly string[]).not.toContain("between");
  });
});

describe("/between redirects", () => {
  it("every /between URL and the old feed redirect permanently to together", () => {
    expect(LEGACY_REDIRECTS.slice(0, 3)).toEqual([
      { source: "/between", destination: "/together/", permanent: true },
      { source: "/between/:path*", destination: "/together/:path*", permanent: true },
      { source: "/rss/between.xml", destination: "/rss/together.xml", permanent: true },
    ]);
    // r12: the rest are the old Hebrew developer tag pages, moved to their English tags, then the merged tags
    expect(LEGACY_REDIRECTS.slice(3)).toEqual([...DEVELOPER_TAG_REDIRECTS, ...MERGED_TAG_REDIRECTS]);
  });
  it("next.config.ts returns them from redirects()", () => {
    const src = fs.readFileSync(path.resolve(__dirname, "../../next.config.ts"), "utf8");
    expect(src).toMatch(/import \{ LEGACY_REDIRECTS \} from "\.\/src\/lib\/redirects"/);
    expect(src).toMatch(/async redirects\(\)\s*\{\s*return \[\.\.\.LEGACY_REDIRECTS/);
  });
});

describe("stored data moves from between to together", () => {
  it("comments keyed between/<slug> are read as together/<slug>", async () => {
    const db = await createPgliteClient();
    await createSqlStore(db).listVisible("together", "x"); // creates the schema
    await db.query(
      `INSERT INTO comments (post_slug, author_name, author_id, body, mode) VALUES ('two', 'א', 'anon:a', 'ישן', 'between')`,
    );
    const store = createSqlStore(db); // a fresh store (a cold start) runs the migration
    expect((await store.listVisible("together", "two")).map((c) => [c.mode, c.body])).toEqual([["together", "ישן"]]);
    expect(await db.query(`SELECT 1 FROM comments WHERE mode = 'between'`)).toEqual([]);
  });

  it("view totals and today's visitor rows move, summed with any together rows, and only once", async () => {
    const db = await createPgliteClient();
    await createViewStore(db).counts([{ mode: "together", slug: "s" }]); // creates the schema
    await db.query(`INSERT INTO item_view_totals (mode, slug, views) VALUES ('between', 's', 5), ('together', 's', 2), ('between', 'only', 3)`);
    await db.query(
      `INSERT INTO item_views (mode, slug, day, visitor, ip) VALUES ('between', 's', '2026-10-23', 'v1', 'i'), ('together', 's', '2026-10-23', 'v1', 'i')`,
    );
    const keys = [{ mode: "together" as const, slug: "s" }, { mode: "together" as const, slug: "only" }];
    const counts = await createViewStore(db).counts(keys);
    expect(counts.get("together/s")).toBe(7);
    expect(counts.get("together/only")).toBe(3);
    // A second cold start (and two at once) changes nothing.
    await Promise.all([createViewStore(db).counts(keys), createViewStore(db).counts(keys)]);
    expect((await createViewStore(db).counts(keys)).get("together/s")).toBe(7);
    expect(await db.query(`SELECT 1 FROM item_view_totals WHERE mode = 'between'`)).toEqual([]);
    expect(await db.query(`SELECT 1 FROM item_views WHERE mode = 'between'`)).toEqual([]);
    // The visitor already counted today under between is still counted once under together.
    const again = await createViewStore(db).record(
      { mode: "together", slug: "s", day: "2026-10-23", visitor: "v1", ip: "i" },
      { max: 100, windowMs: 60_000 },
    );
    expect(again).toEqual({ counted: false, views: 7 });
  });
});
