// The analytics read the same database as comments, newsletter and views. On Neon that is one database, so the
// report can join across them. Locally each store runs its own in-memory PGlite, so a fresh PGlite here would see
// none of their rows: with the stub the report uses the labelled stub dataset instead (stub.ts).
import type { SqlClient } from "../comments/store";

const g = globalThis as unknown as { __analyticsDb?: Promise<SqlClient> };

/** Neon when DATABASE_URL is set, otherwise null. */
export function getAnalyticsDb(): Promise<SqlClient | null> {
  const url = process.env.DATABASE_URL;
  if (!url) return Promise.resolve(null);
  return (g.__analyticsDb ??= (async () => {
    const { createNeonClient } = await import("../comments/neon");
    return createNeonClient(url);
  })().catch((err) => {
    g.__analyticsDb = undefined;
    throw err;
  }));
}

/** Whether a table exists yet (the store that owns it creates it on first use). */
export async function hasTable(db: SqlClient, table: string): Promise<boolean> {
  const rows = await db.query(`SELECT to_regclass($1) IS NOT NULL AS ok`, [table]);
  return rows[0]?.ok === true;
}

/** YYYY-MM-DD in UTC. */
export const utcDay = (d: Date): string => d.toISOString().slice(0, 10);

/** `day` shifted by `n` days (negative goes back), YYYY-MM-DD. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return utcDay(d);
}
