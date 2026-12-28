import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  calls: [] as { credentials?: unknown; scopes?: string[] }[],
  tokenError: null as Error | null,
  token: "SENTINEL-TOKEN" as string | null,
}));
vi.mock("google-auth-library", () => ({
  GoogleAuth: class {
    constructor(opts: { credentials?: unknown; scopes?: string[] }) {
      h.calls.push(opts);
    }
    async getClient() {
      return {
        getAccessToken: async () => {
          if (h.tokenError) throw h.tokenError;
          return { token: h.token };
        },
      };
    }
  },
}));

import { ga4AccessToken, googleAccessToken } from "../../src/lib/analytics/ga4-token";
import { GA4_SCOPE } from "../../src/lib/analytics/ga4";

beforeEach(() => {
  h.calls.length = 0;
  h.tokenError = null;
  h.token = "SENTINEL-TOKEN";
  vi.stubEnv("GA4_SA_KEY_B64", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("googleAccessToken", () => {
  it("asks for exactly the scope it is given", async () => {
    await expect(googleAccessToken("https://example.test/scope")).resolves.toBe("SENTINEL-TOKEN");
    expect(h.calls[0].scopes).toEqual(["https://example.test/scope"]);
  });

  it("ga4AccessToken uses the GA4 scope", async () => {
    await ga4AccessToken();
    expect(h.calls[0].scopes).toEqual([GA4_SCOPE]);
  });

  it("fails with a fixed message that carries no detail", async () => {
    h.tokenError = new Error("SENTINEL-TOKEN leaked detail");
    const err = (await googleAccessToken("s").catch((e) => e)) as Error;
    expect(err.message).toBe("ga4: token request failed");
    expect(err.message).not.toContain("SENTINEL");
  });

  it("fails when Google returns no token", async () => {
    h.token = null;
    await expect(googleAccessToken("s")).rejects.toThrow(/^ga4: token request failed$/);
  });
});
