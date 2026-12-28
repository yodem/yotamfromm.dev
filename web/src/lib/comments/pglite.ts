import { createSqlStore, type CommentStore, type SqlClient } from "./store";

/** In-memory Postgres in WASM as a SqlClient (the local and test stand-in for Neon). */
export async function createPgliteClient(): Promise<SqlClient> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  return {
    async query(text, params) {
      const res = await db.query<Record<string, unknown>>(text, params as unknown[] | undefined);
      return res.rows;
    },
    async transaction(statements) {
      return db.transaction(async (tx) => {
        const out: Record<string, unknown>[][] = [];
        for (const s of statements) out.push((await tx.query<Record<string, unknown>>(s.text, s.params as unknown[] | undefined)).rows);
        return out;
      });
    },
  };
}

/** Local stand-in for Neon: in-memory Postgres in WASM. Imported only when isStubEnabled(). */
export async function createPgliteStore(): Promise<CommentStore> {
  return createSqlStore(await createPgliteClient());
}
