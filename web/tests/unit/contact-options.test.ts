import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTACT_TOPICS, parseContact } from "../../src/lib/contact";
import { MODES } from "../../src/lib/schema";

const base = { name: "Ada", email: "ada@example.com", message: "Hello there, a real message." };
const he = JSON.parse(readFileSync("messages/he.json", "utf8"));

describe("contact topic and side (r8 A2)", () => {
  it("offers at least three topics from the data file", () => {
    expect(CONTACT_TOPICS.length).toBeGreaterThanOrEqual(3);
  });
  it("accepts every known topic and mode and returns them", () => {
    for (const t of CONTACT_TOPICS) for (const mode of MODES) {
      const r = parseContact({ ...base, topic: t.id, mode });
      expect(r).toEqual({ ok: true, value: expect.objectContaining({ topic: t.id, mode }) });
    }
  });
  it("still accepts a payload without them", () => {
    expect(parseContact(base).ok).toBe(true);
  });
  it("rejects unknown topic and unknown mode", () => {
    expect(parseContact({ ...base, topic: "nope" }).ok).toBe(false);
    expect(parseContact({ ...base, mode: "admin" }).ok).toBe(false);
  });
  it("has a label for every side in the modes namespace", () => {
    for (const m of MODES) expect(he.modes[m]).toBeTruthy();
  });
});

describe("contact route carries topic and mode", () => {
  it("answers 200 for a valid payload and 400 for an unknown topic", async () => {
    process.env.E2E_STUB = "1";
    const { POST } = await import("../../src/app/api/contact/route");
    const mk = (extra: object, ip: string) =>
      new Request("http://localhost/api/contact/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": ip },
        body: JSON.stringify({ ...base, ...extra }),
      });
    const ok = await POST(mk({ topic: CONTACT_TOPICS[0].id, mode: "philosopher" }, "198.51.100.41"));
    expect(ok.status).toBe(200);
    const bad = await POST(mk({ topic: "nope", mode: "philosopher" }, "198.51.100.42"));
    expect(bad.status).toBe(400);
    const badMode = await POST(mk({ topic: CONTACT_TOPICS[0].id, mode: "x" }, "198.51.100.43"));
    expect(badMode.status).toBe(400);
  });
});
