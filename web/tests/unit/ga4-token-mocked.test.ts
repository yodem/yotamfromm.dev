import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GA4_SCOPE } from "../../src/lib/analytics/ga4";

// The library is mocked here (it records how it was built), so no token request ever leaves the process.
const h = vi.hoisted(() => ({
  calls: [] as { credentials?: { client_email: string }; scopes?: string[] }[],
  tokenError: null as Error | null,
}));
vi.mock("google-auth-library", () => ({
  GoogleAuth: class {
    constructor(opts: { credentials?: { client_email: string }; scopes?: string[] }) {
      h.calls.push(opts);
    }
    async getClient() {
      return {
        getAccessToken: async () => {
          if (h.tokenError) throw h.tokenError;
          return { token: "t" };
        },
      };
    }
  },
}));

import { ga4AccessToken } from "../../src/lib/analytics/ga4-token";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const fixture = { client_email: "ga4-reader@example.iam.gserviceaccount.com", private_key: privateKey };
const key64 = Buffer.from(JSON.stringify(fixture)).toString("base64");

beforeEach(() => {
  h.calls.length = 0;
  h.tokenError = null;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("ga4AccessToken", () => {
  it("prefers the env key over the file path", async () => {
    vi.stubEnv("GA4_SA_KEY_B64", key64);
    vi.stubEnv("GOOGLE_APPLICATION_CREDENTIALS", "/k.json");
    await expect(ga4AccessToken()).resolves.toBe("t");
    expect(h.calls[0].credentials?.client_email).toBe(fixture.client_email);
    expect(h.calls[0].scopes).toEqual([GA4_SCOPE]);
  });

  it("falls back to the file path", async () => {
    vi.stubEnv("GA4_SA_KEY_B64", "");
    vi.stubEnv("GOOGLE_APPLICATION_CREDENTIALS", "/k.json");
    await expect(ga4AccessToken()).resolves.toBe("t");
    expect(h.calls).toHaveLength(1);
    expect(h.calls[0].credentials).toBeUndefined();
  });

  it("wraps token failures in a fixed message", async () => {
    vi.stubEnv("GA4_SA_KEY_B64", "");
    h.tokenError = new Error("secret-ish detail");
    await expect(ga4AccessToken()).rejects.toThrow(/^ga4: token request failed$/);
  });
});
