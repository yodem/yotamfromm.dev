import { generateKeyPairSync } from "node:crypto";
import { GoogleAuth } from "google-auth-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GA4_SCOPE } from "../../src/lib/analytics/ga4";
import { serviceAccountFromEnv } from "../../src/lib/analytics/ga4-token";

// Keys are generated per run: no PEM is committed.
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const fixture = { client_email: "ga4-reader@example.iam.gserviceaccount.com", private_key: privateKey };
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64");
const asEnv = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;
const BAD = "ga4: GA4_SA_KEY_B64 is not a valid service-account key";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("serviceAccountFromEnv", () => {
  it("returns null when GA4_SA_KEY_B64 is unset or blank", () => {
    expect(serviceAccountFromEnv(asEnv({}))).toBeNull();
    expect(serviceAccountFromEnv(asEnv({ GA4_SA_KEY_B64: "  " }))).toBeNull();
  });

  it("decodes client_email and private_key", () => {
    expect(serviceAccountFromEnv(asEnv({ GA4_SA_KEY_B64: b64({ ...fixture, extra: 1 }) }))).toEqual(fixture);
  });

  it("restores escaped newlines in private_key", () => {
    const escaped = { ...fixture, private_key: fixture.private_key.replace(/\n/g, "\\n") };
    expect(serviceAccountFromEnv(asEnv({ GA4_SA_KEY_B64: b64(escaped) }))?.private_key).toBe(fixture.private_key);
  });

  it("rejects a malformed key without echoing it", () => {
    const inputs = [
      "not-base64!!",
      Buffer.from("{").toString("base64"),
      b64({ client_email: "x" }),
      b64({ client_email: "x", private_key: "nope" }),
    ];
    for (const input of inputs) {
      let message = "";
      try {
        serviceAccountFromEnv(asEnv({ GA4_SA_KEY_B64: input }));
      } catch (e) {
        message = (e as Error).message;
      }
      expect(message).toBe(BAD);
      expect(message).not.toContain(input);
    }
  });

  it("builds a real JWT client from a generated key", async () => {
    const credentials = serviceAccountFromEnv(asEnv({ GA4_SA_KEY_B64: b64(fixture) }))!;
    const client = await new GoogleAuth({ credentials, scopes: [GA4_SCOPE] }).getClient();
    expect((client as unknown as { email: string }).email).toBe(fixture.client_email);
  });
});
