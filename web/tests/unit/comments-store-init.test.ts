import { describe, expect, it } from "vitest";
import { createSqlStore, type SqlClient } from "../../src/lib/comments/store";

describe("finding 2: a failed initialization is not cached", () => {
  it("retries the schema after a transient failure instead of reusing the rejected promise", async () => {
    let calls = 0;
    const db: SqlClient = {
      async query(text) {
        calls++;
        if (calls === 1) throw new Error("connection reset"); // first CREATE TABLE fails
        if (/FROM comments/.test(text)) return [];
        return [];
      },
      async transaction() {
        return [];
      },
    };
    const store = createSqlStore(db);
    await expect(store.listVisible("philosopher", "p")).rejects.toThrow("connection reset");
    await expect(store.listVisible("philosopher", "p")).resolves.toEqual([]); // second call re-runs init and works
    expect(calls).toBeGreaterThan(2);
  });
});
