import { describe, expect, it } from "vitest";
import { parseCommentRequest, validateComment, countLinks } from "@/lib/comments/validate";

describe("validateComment", () => {
  it("accepts a normal comment and trims it", () => {
    expect(validateComment("  Thank you.  ")).toEqual({ ok: true, text: "Thank you." });
  });
  it("rejects empty and whitespace-only", () => {
    expect(validateComment("")).toEqual({ ok: false, error: "empty" });
    expect(validateComment(" \n\t ")).toEqual({ ok: false, error: "empty" });
  });
  it("accepts exactly 2,000 characters and rejects 2,001", () => {
    expect(validateComment("a".repeat(2000)).ok).toBe(true);
    expect(validateComment("a".repeat(2001))).toEqual({ ok: false, error: "too_long" });
  });
  it("allows 2 links and rejects 3", () => {
    expect(validateComment("see https://a.example and http://b.example").ok).toBe(true);
    expect(validateComment("https://a.example https://b.example https://c.example")).toEqual({
      ok: false,
      error: "too_many_links",
    });
  });
  it("counts mailto links too", () => {
    expect(countLinks("mailto:a@b.co https://x.example http://y.example")).toBe(3);
  });
  it("keeps <script> as plain text", () => {
    const r = validateComment("<script>alert(1)</script>");
    expect(r).toEqual({ ok: true, text: "<script>alert(1)</script>" });
  });
  it("strips control characters but keeps newlines and Hebrew", () => {
    const r = validateComment("שלום\u0000 עולם\nשורה");
    expect(r).toEqual({ ok: true, text: "שלום עולם\nשורה" });
  });
});

describe("parseCommentRequest (field allowlist)", () => {
  const ok = { post: "ecclesiastes-two-are-better", body: "hi", website: "" };
  it("accepts the three known fields", () => {
    expect(parseCommentRequest(ok)).toEqual({ ok: true, value: { post: ok.post, body: "hi" } });
  });
  it("rejects an unknown field (no mass assignment)", () => {
    const r = parseCommentRequest({ ...ok, authorId: "x", status: "visible" });
    expect(r.ok).toBe(false);
  });
  it("rejects a filled honeypot", () => {
    expect(parseCommentRequest({ ...ok, website: "http://spam.example" })).toEqual({ ok: false, error: "spam" });
  });
  it("rejects a bad post slug and non-objects", () => {
    expect(parseCommentRequest({ ...ok, post: "../etc/passwd" }).ok).toBe(false);
    expect(parseCommentRequest(null).ok).toBe(false);
    expect(parseCommentRequest("x").ok).toBe(false);
  });
  it("passes the body error through", () => {
    expect(parseCommentRequest({ ...ok, body: "a".repeat(2001) })).toEqual({ ok: false, error: "too_long" });
  });
});
