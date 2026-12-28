import { createSqlStore, type CommentStore, type SqlClient } from "./store";

/** Neon serverless Postgres over HTTP as a SqlClient (shared by the comment and newsletter stores). */
export async function createNeonClient(url: string): Promise<SqlClient> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return {
    async query(text, params) {
      const rows = await sql.query(text, (params ?? []) as unknown[]);
      return rows as Record<string, unknown>[];
    },
    // https://neon.com/docs/serverless/serverless-driver#issue-multiple-queries-with-the-transaction-function
    // READ COMMITTED is pinned, not left to the database default: every capped insert (comment rate limit,
    // confirmation-mail cap) takes an advisory lock and then counts in a LATER statement, which is only correct when
    // each statement gets a fresh snapshot. Under REPEATABLE READ the count would miss rows committed while it waited.
    async transaction(statements) {
      const results = await sql.transaction(
        statements.map((s) => sql.query(s.text, (s.params ?? []) as unknown[])),
        { isolationLevel: "ReadCommitted" },
      );
      return results as Record<string, unknown>[][];
    },
  };
}

/** Production store: Neon serverless Postgres over HTTP. Imported only when DATABASE_URL is set. */
export async function createNeonStore(url: string): Promise<CommentStore> {
  return createSqlStore(await createNeonClient(url));
}
