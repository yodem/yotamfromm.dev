import { describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createSqlStore } from "../../src/lib/comments/store";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

describe("v3 comment store", () => {
  it("migrates a v1 table in place: old rows become philosopher comments", async () => {
    const db = await createPgliteClient();
    // The v1 schema, as it exists on Neon today.
    await db.query(`CREATE TABLE comments (
      id SERIAL PRIMARY KEY, post_slug TEXT NOT NULL, author_name TEXT NOT NULL, author_id TEXT NOT NULL,
      body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'visible', removed_reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), ip_hash TEXT)`);
    await db.query(`INSERT INTO comments (post_slug, author_name, author_id, body) VALUES ('old-post', 'v1', 'github:1', 'ישן')`);
    const store = createSqlStore(db);
    const rows = await store.listVisible("philosopher", "old-post");
    expect(rows.map((r) => [r.mode, r.body])).toEqual([["philosopher", "ישן"]]);
    expect(await store.listVisible("together", "old-post")).toEqual([]);
  });

  it("stores the optional email but never returns it from any read", async () => {
    const db = await createPgliteClient();
    const store = createSqlStore(db);
    const added = await store.addIfAllowed(
      { mode: "together", postSlug: "p", authorName: "דנה", authorId: "anon:x", body: "b", ipHash: "h", authorEmail: "dana@example.com" },
      { max: 3, windowMs: 600_000 },
    );
    expect(added.ok).toBe(true);
    const raw = await db.query(`SELECT author_email FROM comments`);
    expect(raw[0].author_email).toBe("dana@example.com");
    for (const out of [added, await store.listVisible("together", "p"), await store.listRecent(10)]) {
      expect(JSON.stringify(out)).not.toContain("dana@example.com");
    }
  });
});
