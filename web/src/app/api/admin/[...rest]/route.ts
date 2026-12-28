import { notFoundResponse, requireAdminApi } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

// Any other /api/admin/* path: the allowlist first (401 / 403 / 503), then 404 for the admin.
// There is no collection-level route, so no bulk or hard delete of comments exists.
async function nf(): Promise<Response> {
  const admin = await requireAdminApi();
  return admin instanceof Response ? admin : notFoundResponse();
}
export { nf as GET, nf as HEAD, nf as OPTIONS, nf as POST, nf as PUT, nf as PATCH, nf as DELETE };
