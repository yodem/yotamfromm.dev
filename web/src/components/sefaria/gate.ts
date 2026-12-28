import { cookies } from "next/headers";
import { adminGate, type AdminGate } from "@/lib/admin-guard";
import { sessionCookie } from "@/lib/config";

// B6 (pending-fixes, round 4 security review): the third-party linker script never runs next to an admin session.
// Checked on the server in the philosopher and together root layouts, before <SefariaLinker /> is rendered at all.

/** Pure: the linker loads unless this request carries the admin's session. */
export function linkerAllowed(gate: AdminGate): boolean {
  return gate.kind !== "ok";
}

/**
 * The current request's answer. Reading the cookie makes these layouts render per request (a prerendered page would
 * bake in the build's "no session" answer). No session cookie → allowed without reaching Auth.js; otherwise the full
 * admin gate decides (a signed-in reader who is not the admin still gets the linker). Fails closed on an error.
 */
export async function linkerAllowedForRequest(): Promise<boolean> {
  // Outside the try: during prerendering cookies() throws Next's own "dynamic usage" signal, which must reach Next.
  const jar = await cookies();
  const name = sessionCookie().name;
  // Auth.js may chunk a large token into name.0, name.1, ...
  const hasSession = jar.getAll().some((c) => c.name === name || c.name.startsWith(`${name}.`));
  if (!hasSession) return true;
  try {
    return linkerAllowed(await adminGate());
  } catch {
    return false;
  }
}
