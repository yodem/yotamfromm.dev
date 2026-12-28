import { isAuthConfigured } from "./config";

export interface AppSession {
  user: { uid: string; githubId?: string; name?: string | null };
}

/**
 * The signed-in user, or null. Auth.js is imported only inside the configured branch: with no
 * AUTH_SECRET, auth() throws MissingSecret (HTTP 500), so an unconfigured site must never reach it.
 */
export async function getSession(): Promise<AppSession | null> {
  if (!isAuthConfigured()) return null;
  try {
    const { auth } = await import("@/auth");
    const s = await auth();
    const user = s?.user as { uid?: string; githubId?: string; name?: string | null } | undefined;
    if (!user?.uid) return null;
    return { user: { uid: user.uid, githubId: user.githubId, name: user.name } };
  } catch {
    return null;
  }
}
