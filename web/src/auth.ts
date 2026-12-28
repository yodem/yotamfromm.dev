// Auth.js v5. Imported ONLY (dynamically) after config.ts says auth is configured: with no AUTH_SECRET,
// any auth() call or /api/auth/* request throws MissingSecret (HTTP 500).
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { appSecret, isStubEnabled, sessionCookie } from "@/lib/config";
import { safeCallbackPath } from "@/lib/callback";

declare module "next-auth" {
  interface Session {
    user: { uid: string; githubId?: string } & import("next-auth").DefaultSession["user"];
  }
}

const providers: Provider[] = [];
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);
if (isStubEnabled()) {
  // Test stand-in: pick a numeric user id. Never present on Vercel (isStubEnabled is false there).
  providers.push(
    Credentials({
      id: "stub",
      name: "Stub sign-in (tests)",
      credentials: { userId: { label: "User id (digits)", type: "text" } },
      authorize(credentials) {
        const id = String(credentials?.userId ?? "");
        return /^\d{1,12}$/.test(id) ? { id, name: `Stub ${id}` } : null;
      },
    }),
  );
}

const cookie = sessionCookie();
const cookieOpts = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: cookie.secure };

export const { handlers, auth } = NextAuth({
  providers,
  secret: appSecret() ?? undefined,
  trustHost: isStubEnabled() || undefined,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60, updateAge: 60 * 60 },
  cookies: {
    sessionToken: { name: cookie.name, options: cookieOpts },
  },
  callbacks: {
    jwt({ token, account, user }) {
      if (account) {
        // First sign-in only: fix the immutable identifiers from the provider, never from the request.
        token.uid = `${account.provider}:${account.providerAccountId ?? user?.id}`;
        if (account.provider === "github") token.githubId = String(account.providerAccountId);
        else if (account.provider === "stub") token.githubId = String(user?.id);
        else delete token.githubId;
      }
      return token;
    },
    session({ session, token }) {
      session.user.uid = String(token.uid ?? "");
      session.user.githubId = token.githubId ? String(token.githubId) : undefined;
      return session;
    },
    redirect({ url, baseUrl }) {
      // Relative paths only (no open redirect). Same-origin absolute URLs are reduced to their path.
      try {
        const u = new URL(url, baseUrl);
        if (u.origin !== new URL(baseUrl).origin) return baseUrl;
        return baseUrl + safeCallbackPath(u.pathname + u.search + u.hash);
      } catch {
        return baseUrl;
      }
    },
  },
});
