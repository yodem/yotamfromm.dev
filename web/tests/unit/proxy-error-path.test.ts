// Review follow-up (2026-11-03): a missing section URL with a dot (/developer/missing.html) must still pass through the
// proxy, so global-not-found learns the section from SITE_PATH_HEADER instead of falling back to the home look.
import { describe, expect, it } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "@/proxy";

const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url, nextConfig: { trailingSlash: true } });

describe("proxy matcher and section 404s", () => {
  it("covers dotted paths inside the three sections", () => {
    for (const url of ["/developer/missing.html", "/philosopher/old/page.php", "/together/x.y/"]) expect(matches(url), url).toBe(true);
  });
  it("still skips api, admin, _next and root-level files", () => {
    for (const url of ["/api/comments/", "/admin/", "/_next/static/chunks/a.js", "/favicon.ico", "/media/character/base.webp"])
      expect(matches(url), url).toBe(false);
  });
});
