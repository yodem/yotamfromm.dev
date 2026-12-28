import { describe, expect, it } from "vitest";
import { commentSucceeded, contactSucceeded, newsletterSucceeded } from "@/lib/analytics/outcomes";

describe("newsletterSucceeded", () => {
  it("is true for 202 with ok: true", () => {
    expect(newsletterSucceeded(202, { ok: true })).toBe(true);
    expect(newsletterSucceeded(200, { ok: true })).toBe(true);
  });
  it("is false for 4xx, 5xx and 429", () => {
    for (const s of [400, 403, 429, 500, 503]) expect(newsletterSucceeded(s, { ok: true })).toBe(false);
  });
  it("is false for 2xx with ok false or missing, or a spam body", () => {
    expect(newsletterSucceeded(202, { ok: false })).toBe(false);
    expect(newsletterSucceeded(202, {})).toBe(false);
    expect(newsletterSucceeded(202, { ok: "true" })).toBe(false);
    expect(newsletterSucceeded(400, { error: "spam" })).toBe(false);
  });
  it("is false for a missing or non-object body", () => {
    for (const b of [undefined, null, "ok", 1, true]) expect(newsletterSucceeded(202, b)).toBe(false);
  });
});

describe("contactSucceeded", () => {
  it("is true on 2xx", () => {
    expect(contactSucceeded(200)).toBe(true);
    expect(contactSucceeded(204)).toBe(true);
  });
  it("is false on 3xx, 4xx, 5xx and 429", () => {
    for (const s of [303, 400, 403, 429, 502, 503]) expect(contactSucceeded(s)).toBe(false);
  });
});

describe("commentSucceeded", () => {
  it("is false for the honeypot's fake 201 comment (id 0)", () => {
    expect(commentSucceeded(201, { comment: { id: 0, authorName: "x", body: "y", createdAt: "2026-01-01T00:00:00Z", mine: false } })).toBe(false);
  });
  it("is false without a numeric id", () => {
    expect(commentSucceeded(201, { comment: { id: "7" } })).toBe(false);
  });
  it("is true on 2xx with a comment", () => {
    expect(commentSucceeded(200, { comment: { id: 1 } })).toBe(true);
    expect(commentSucceeded(201, { comment: { id: 1 } })).toBe(true);
  });
  it("is false for 4xx, 5xx and 429", () => {
    for (const s of [400, 401, 429, 500, 503]) expect(commentSucceeded(s, { comment: { id: 1 } })).toBe(false);
  });
  it("is false for 2xx without a comment", () => {
    expect(commentSucceeded(200, {})).toBe(false);
    expect(commentSucceeded(200, { comment: null })).toBe(false);
    expect(commentSucceeded(200, { ok: true })).toBe(false);
  });
  it("is false for a missing or non-object body", () => {
    for (const b of [undefined, null, "x", 1]) expect(commentSucceeded(200, b)).toBe(false);
  });
});
