// The one place that touches Google credentials. The service account comes from GA4_SA_KEY_B64 (base64 of the whole
// JSON key file; Vercel functions have no file to point at), else google-auth-library reads the file at
// GOOGLE_APPLICATION_CREDENTIALS itself. The key is never logged or returned, and every error here is a fixed string
// that carries no part of it; callers only ever see a short-lived token.
// Static import so Vercel's file tracing bundles the package with the analytics routes.
import { GoogleAuth } from "google-auth-library";
import { GA4_SCOPE } from "./ga4";

const BAD_KEY = "ga4: GA4_SA_KEY_B64 is not a valid service-account key";

/** The service account from GA4_SA_KEY_B64, null when unset or blank. Throws a fixed message when it is malformed. */
export function serviceAccountFromEnv(env: NodeJS.ProcessEnv = process.env): { client_email: string; private_key: string } | null {
  const raw = env.GA4_SA_KEY_B64?.trim();
  if (!raw) return null;
  let parsed: unknown;
  try {
    // Buffer.from(.., "base64") never throws; garbage fails the JSON and field checks below.
    parsed = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
  } catch {
    throw new Error(BAD_KEY);
  }
  const o = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  const { client_email, private_key } = o;
  if (typeof client_email !== "string" || !client_email || typeof private_key !== "string" || !private_key) throw new Error(BAD_KEY);
  // Some secret stores keep the PEM's newlines as a literal backslash-n.
  const pem = private_key.replace(/\\n/g, "\n");
  if (!pem.includes("BEGIN PRIVATE KEY")) throw new Error(BAD_KEY);
  return { client_email, private_key: pem };
}

/** A short-lived access token for any scope, from the same key loading as GA4. Errors are fixed strings. */
export async function googleAccessToken(scope: string): Promise<string> {
  const credentials = serviceAccountFromEnv();
  const auth = new GoogleAuth(credentials ? { credentials, scopes: [scope] } : { scopes: [scope] });
  try {
    const client = await auth.getClient();
    const { token } = await client.getAccessToken();
    if (!token) throw new Error("no token");
    return token;
  } catch {
    throw new Error("ga4: token request failed");
  }
}

export function ga4AccessToken(): Promise<string> {
  return googleAccessToken(GA4_SCOPE);
}
