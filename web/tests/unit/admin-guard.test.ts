import { describe, expect, it } from "vitest";
import { isAllowlisted } from "@/lib/admin-guard";
import { safeCallbackPath } from "@/lib/callback";

describe("isAllowlisted", () => {
  const s = (githubId?: string) => ({ user: { uid: "github:" + githubId, githubId } });
  it("matches the immutable GitHub id exactly", () => {
    expect(isAllowlisted(s("1001"), "1001")).toBe(true);
  });
  it("rejects a different id, no id, no session and an unset allowlist", () => {
    expect(isAllowlisted(s("2002"), "1001")).toBe(false);
    expect(isAllowlisted(s(undefined), "1001")).toBe(false);
    expect(isAllowlisted(null, "1001")).toBe(false);
    expect(isAllowlisted(s("1001"), "")).toBe(false);
    expect(isAllowlisted(s("1001"), undefined)).toBe(false);
  });
  it("does not match on a prefix or a number-like string", () => {
    expect(isAllowlisted(s("10010"), "1001")).toBe(false);
    expect(isAllowlisted(s("1001 "), "1001")).toBe(false);
  });
});

describe("safeCallbackPath", () => {
  it("keeps relative paths", () => {
    expect(safeCallbackPath("/en/phil/blog/x/#comments")).toBe("/en/phil/blog/x/#comments");
    expect(safeCallbackPath("/admin/")).toBe("/admin/");
  });
  it("rejects everything else", () => {
    for (const bad of ["//evil.example", "https://evil.example", "/\\evil.example", "\\\\evil", "javascript:1", "", "evil", "/a://b", null, undefined]) {
      expect(safeCallbackPath(bad as string | null | undefined)).toBe("/");
    }
  });
});
