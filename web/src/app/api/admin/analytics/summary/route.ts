import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { json, unavailable } from "@/lib/http";
import { loadWeeklySummary } from "@/lib/analytics/summary";

export const dynamic = "force-dynamic";
// google-auth-library needs Node crypto.
export const runtime = "nodejs";

/**
 * GET the weekly analytics summary (JSON) for /content ideate. Admin only (401 signed out, 403 anyone else). Counts
 * only: no reader data. stub: true marks fixture numbers.
 */
export async function GET() {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  try {
    return json(await loadWeeklySummary(), 200, { "cache-control": "no-store" });
  } catch {
    return unavailable();
  }
}

export { otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as POST, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
