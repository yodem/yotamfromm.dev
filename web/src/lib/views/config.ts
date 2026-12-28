// View counts need a database and a secret (for the daily-salted visitor key). The local stub (PGlite) counts.
// Read from process.env when called, never at module scope.
import { appSecret, isStubEnabled } from "../config";

export function viewsEnabled(): boolean {
  if (isStubEnabled()) return true;
  return Boolean(process.env.DATABASE_URL) && appSecret() != null;
}

/** New counted views per IP key: 60 per 10 minutes (a whole office behind one NAT still counts). */
export const VIEW_RATE_LIMIT = { max: 60, windowMs: 10 * 60_000 } as const;
