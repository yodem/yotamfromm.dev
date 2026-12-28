import { triggerForbidden } from "@/lib/e2e-routes";

// Test-only: answers 403 through this group's forbidden.tsx when E2E_TEST_ROUTES=1 (never on Vercel), else 404.
export const dynamic = "force-dynamic";

export default function E2eForbidden() {
  triggerForbidden();
}
