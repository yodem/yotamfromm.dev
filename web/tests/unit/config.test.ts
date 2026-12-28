import { afterEach, describe, expect, it, vi } from "vitest";
import { commentsEnabled } from "@/lib/comments/config";
import {
  isAdminConfigured,
  isAuthConfigured,
  isStubEnabled,
  sessionCookie,
} from "@/lib/config";

const KEYS = [
  "E2E_STUB", "VERCEL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET", "ADMIN_GITHUB_ID", "DATABASE_URL", "RESEND_API_KEY",
];
afterEach(() => vi.unstubAllEnvs());
function clean() {
  for (const k of KEYS) vi.stubEnv(k, "");
}

describe("isStubEnabled", () => {
  it("is on only with E2E_STUB=1 and no VERCEL", () => {
    clean();
    expect(isStubEnabled()).toBe(false);
    vi.stubEnv("E2E_STUB", "1");
    expect(isStubEnabled()).toBe(true);
  });
  it("is off when VERCEL=1, even with E2E_STUB=1", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    vi.stubEnv("VERCEL", "1");
    expect(isStubEnabled()).toBe(false);
  });
  it("is off for any E2E_STUB value other than 1", () => {
    clean();
    vi.stubEnv("E2E_STUB", "true");
    expect(isStubEnabled()).toBe(false);
  });
});

describe("configured flags with no env", () => {
  it("everything is not configured", () => {
    clean();
    expect(isAuthConfigured()).toBe(false);
    expect(isAdminConfigured()).toBe(false);
    expect(commentsEnabled()).toBe(false);
  });
});

describe("admin configured", () => {
  it("needs the secret, the GitHub app and the allowlist id", () => {
    clean();
    vi.stubEnv("AUTH_SECRET", "s");
    vi.stubEnv("AUTH_GITHUB_ID", "a");
    vi.stubEnv("AUTH_GITHUB_SECRET", "b");
    expect(isAdminConfigured()).toBe(false);
    vi.stubEnv("ADMIN_GITHUB_ID", "1001");
    expect(isAdminConfigured()).toBe(true);
  });
  it("stub mode needs only the allowlist id", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    expect(isAdminConfigured()).toBe(false);
    vi.stubEnv("ADMIN_GITHUB_ID", "1001");
    expect(isAdminConfigured()).toBe(true);
  });
  it("stub mode is not enough on Vercel", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("ADMIN_GITHUB_ID", "1001");
    expect(isAdminConfigured()).toBe(false);
  });
});

describe("comments enabled (v3 open comments: what the proxy's x-comments header reports)", () => {
  it("needs a database and a secret, no sign-in provider", () => {
    clean();
    vi.stubEnv("AUTH_SECRET", "s");
    expect(commentsEnabled()).toBe(false);
    vi.stubEnv("DATABASE_URL", "postgres://x");
    expect(commentsEnabled()).toBe(true);
  });
  it("stub mode is enabled by itself, but not on Vercel", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    expect(commentsEnabled()).toBe(true);
    vi.stubEnv("VERCEL", "1");
    expect(commentsEnabled()).toBe(false);
  });
});

describe("sessionCookie", () => {
  it("uses the __Host- prefix and Secure on a real deployment", () => {
    clean();
    expect(sessionCookie()).toEqual({ name: "__Host-authjs.session-token", secure: true });
  });
  it("uses the __Host- prefix on Vercel even if the stub flag leaks in", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    vi.stubEnv("VERCEL", "1");
    expect(sessionCookie().name).toBe("__Host-authjs.session-token");
  });
  it("only the local stub uses the plain name", () => {
    clean();
    vi.stubEnv("E2E_STUB", "1");
    expect(sessionCookie()).toEqual({ name: "authjs.session-token", secure: false });
  });
});
