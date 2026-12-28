import { test } from "node:test";
import assert from "node:assert/strict";
import { routeFor, shotName } from "./verify.mjs";

test("page.tsx at the app root maps to /", () => {
  assert.deepEqual(routeFor("web/src/app/page.tsx"), { route: "/" });
});

test("nested pages map to their path", () => {
  assert.deepEqual(routeFor("web/src/app/blog/posts/page.mdx"), { route: "/blog/posts" });
});

test("route groups are dropped", () => {
  assert.deepEqual(routeFor("web/src/app/(home)/page.tsx"), { route: "/" });
  assert.deepEqual(routeFor("web/src/app/(developer)/projects/page.tsx"), { route: "/projects" });
});

test("landing-page.tsx is not a page", () => {
  const r = routeFor("web/src/app/landing-page.tsx");
  assert.notDeepEqual(r, { route: "/landing-" });
  assert.deepEqual(r, { route: "/" }); // shared app code still triggers the home check
});

test("dynamic and @slot segments are skipped", () => {
  for (const f of ["web/src/app/blog/[slug]/page.tsx", "web/src/app/[...all]/page.tsx", "web/src/app/@modal/page.tsx"]) {
    assert.deepEqual(routeFor(f), { skip: f });
  }
});

test("screenshot names do not collide", () => {
  const names = ["/", "/home", "/_root", "/a/b", "/a_b", "/a_2fb"].map(shotName);
  assert.equal(new Set(names).size, names.length);
});

test("intercepting, private, admin, api and non-web paths are skipped or ignored", () => {
  for (const f of ["web/src/app/(.)modal/page.tsx", "web/src/app/(..)photo/page.tsx", "web/src/app/_private/page.tsx", "web/src/app/admin/page.tsx"]) {
    assert.deepEqual(routeFor(f), { skip: f });
  }
  assert.equal(routeFor("web/src/app/api/health/route.ts"), null);
  assert.equal(routeFor("README.md"), null);
  assert.equal(routeFor("docs/web/src/app/page.tsx"), null);
});
