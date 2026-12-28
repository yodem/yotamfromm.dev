import { describe, expect, it } from "vitest";
import { emailParts, joinEmail, noscriptEmail } from "@/lib/email";

describe("email obfuscation", () => {
  it("no single part, and no server-side string, is the full address", () => {
    const parts = emailParts();
    expect(parts.length).toBeGreaterThan(1);
    expect(JSON.stringify(parts)).not.toContain("yotamfromm123@gmail.com");
    expect(noscriptEmail(parts)).toBe("yotamfromm123 [at] gmail [dot] com");
  });
  it("the client join rebuilds the address", () => {
    expect(joinEmail(emailParts())).toBe("yotamfromm123@gmail.com");
  });
});
