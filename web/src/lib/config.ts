// Which optional services are configured. Every check reads process.env when called (never at module
// scope), so a build with no env still serves "not configured" and a server with env serves the real thing.
// Auth.js throws MissingSecret (a 500) when AUTH_SECRET is unset, so every caller checks these BEFORE it
// imports or calls anything from "@/auth".
const has = (name: string): boolean => Boolean(process.env[name]);

/** Test stand-ins (stub sign-in, in-memory PGlite): only with E2E_STUB=1 and never on Vercel. */
export function isStubEnabled(): boolean {
  return process.env.E2E_STUB === "1" && !process.env.VERCEL;
}

const githubApp = () => has("AUTH_GITHUB_ID") && has("AUTH_GITHUB_SECRET");
const googleApp = () => has("AUTH_GOOGLE_ID") && has("AUTH_GOOGLE_SECRET");

/** Auth.js can be called at all: a secret and at least one provider (or the stub). */
export function isAuthConfigured(): boolean {
  if (isStubEnabled()) return true;
  return has("AUTH_SECRET") && (githubApp() || googleApp());
}

export function isAdminConfigured(): boolean {
  if (isStubEnabled()) return has("ADMIN_GITHUB_ID");
  return has("AUTH_SECRET") && githubApp() && has("ADMIN_GITHUB_ID");
}


export function isMailConfigured(): boolean {
  return has("RESEND_API_KEY");
}

/** Secret for CSRF tokens and IP hashing. Null when nothing is configured. */
export function appSecret(): string | null {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  return isStubEnabled() ? "e2e-stub-secret-not-for-production" : null;
}

/**
 * Session cookie: __Host- (Secure, Path=/, no Domain) everywhere except the test stub, whose plain-http
 * 127.0.0.1 server cannot honour Secure. Never the plain name on a real deployment.
 */
export function sessionCookie(): { name: string; secure: boolean } {
  const secure = !isStubEnabled();
  return { name: secure ? "__Host-authjs.session-token" : "authjs.session-token", secure };
}
