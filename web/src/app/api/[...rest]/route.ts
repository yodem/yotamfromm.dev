import { notFoundResponse } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

// Any unknown /api/* path: the one 404 that a guarded admin route also gives a non-admin, so the two cannot
// be told apart. Real routes (auth, comments, contact, admin/*) are more specific and win.
const nf = () => notFoundResponse();
export { nf as GET, nf as HEAD, nf as OPTIONS, nf as POST, nf as PUT, nf as PATCH, nf as DELETE };
