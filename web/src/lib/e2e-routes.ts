import { forbidden, notFound } from "next/navigation";

/**
 * Test-only routes (the public 403 trigger): on only with E2E_TEST_ROUTES=1, and never on Vercel (the playwright run is a
 * production build under `next start`, so NODE_ENV cannot tell it apart; the same rule as config.ts's stub switch).
 */
export function testRoutesEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.E2E_TEST_ROUTES === "1" && !env.VERCEL;
}

/** A page that answers 403 through its group's forbidden.tsx; anywhere else it is an ordinary 404. */
export function triggerForbidden(env: Record<string, string | undefined> = process.env): never {
  if (!testRoutesEnabled(env)) notFound();
  forbidden();
}
