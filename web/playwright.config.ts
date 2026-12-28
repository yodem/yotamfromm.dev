import { defineConfig } from "@playwright/test";
import path from "node:path";
import { E2E_PUBLISHED } from "./tests/e2e/published";

// Two servers from one build, on unusual ports, never reused (another session could hold a port with
// different env and we would test the wrong server):
//   bare : NO env at all, no stub. Smoke, unconfigured and header specs.
//   stub : E2E_STUB=1, ADMIN_GITHUB_ID=1001, scratch content folder. Admin and comments specs.
const BARE = Number(process.env.PORT ?? 4417);
const STUB = Number(process.env.STUB_PORT ?? 4418);
const root = process.cwd();
const scratch = path.join(root, ".e2e-content");
const uploads = path.join(root, ".e2e-uploads");
const stubDist = ".e2e-next"; // the stub server's own build: see distDir in next.config.ts
// E2E_SHORT=1 (the pull request job) runs a part of the same tests. What must have run is in tests/e2e/short-set.json.
// The test-integrity gate lists without it, so it always sees the full set.
const SHORT = process.env.E2E_SHORT === "1";
const short = (grep: RegExp) => (SHORT ? { grep } : {});
const flip = `node scripts/e2e-publish-fixture.mjs "${scratch}" ${E2E_PUBLISHED.map((x) => `${x.mode}/${x.slug}`).join(" ")}`;

// Every var the app reads, blanked, so the bare server cannot inherit anything from the shell.
export const BLANK = Object.fromEntries(
  [
    "E2E_STUB", "VERCEL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "AUTH_GOOGLE_ID",
    "AUTH_GOOGLE_SECRET", "AUTH_URL", "ADMIN_GITHUB_ID", "DATABASE_URL", "RESEND_API_KEY", "CONTENT_DIR", "UPLOAD_DIR",
    "PREVIEW_DRAFTS", "SITE_URL", "COMMENTS_SSO_ONLY", "COVER_STAGING_DIR", "COVER_PUBLIC_DIR", "NEXT_DIST_DIR",
    "NEXT_PUBLIC_GA_ID",
  ].map((k) => [k, ""]),
);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  reporter: "line",
  use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    {
      name: "bare",
      // Smoke, redirects, no-JavaScript, the phone menu, and reading pages: English (developer) and Hebrew (r13).
      ...short(/ (smoke|redirects|no-js|r14-drawer|developer-reading)\.spec\.ts |r13: |fits a 375px phone/),
      testMatch: [
        "smoke.spec.ts", "unconfigured.spec.ts", "headers.spec.ts", "feeds.spec.ts",
        // Round 2. shell.spec sets its own viewports (1280 and 375), so it runs here once, not per viewport.
        "shell.spec.ts", "developer.spec.ts", "philosopher.spec.ts", "analytics.spec.ts", "layout.spec.ts",
        // R3: /between/* → /together/* (308).
        "redirects.spec.ts",
        // The home's sections and hero set their own viewports, so they run here once.
        "home-modes.spec.ts", "home-column.spec.ts", "home-hero.spec.ts", "home-hero-doors.spec.ts",
        // R4 H4-11/H4-12: wide reading layout and justified text (sets its own viewports).
        "reading-wide.spec.ts",
        // R6 G26-G28: llms.txt, the Markdown twins and the export panel (published content only).
        "export.spec.ts", "guide.spec.ts", "no-js.spec.ts",
        // r9 P3/H4: the article opener at 1440/1920 and the phone home hero (sets its own viewports).
        "r9-layout.spec.ts",
        // r9b A3: the agents menu stays inside the viewport (sets its own viewports).
        "r9-agents-menu.spec.ts",
        // r10 H8: "How I work" components: the cards, each component page, axe in both themes.
        "r10-how-i-work.spec.ts",
        // r10 A4/S4: the agent-access block and copy fallback, the developer series page.
        "r10-agents.spec.ts", "r10-series.spec.ts",
        // Breadcrumb trail and per-mode tag pages.
        "breadcrumbs.spec.ts",
        // r12 task 3: the developer section in English, left to right (sets its own viewports).
        "developer-english.spec.ts",
        // r14 (reader): the phone drawer has a home link and its mode row fits (sets its own viewports).
        "r14-drawer.spec.ts",
        // The section openers and the long indexes (sets its own viewports).
        "openers.spec.ts",
        // r12 B: the article-and-sidebar reading page (gap to the sidebar, prose read time, prompt copy; own viewports).
        "developer-reading.spec.ts",
        // r12 wide: the reading page is a centred block that grows from 96rem; the sidebar is always one column.
        "developer-wide.spec.ts",
        // r12: a together post cover is the whole 16:9 picture under the cover cap (own viewports).
        "together-cover.spec.ts",
        // r12 tasks 4 and 6: a How I work page with a body reads like a post; the index epigraph.
        "r12-how-i-work-read.spec.ts",
        // Entering the developer side from the Hebrew side: skeleton, then the content rises in.
        "developer-entry.spec.ts",
        // Every published item page at 375px: no body block (a long code line, a table, an embed) widens the column.
        "item-overflow.spec.ts",
      ],
      use: { baseURL: `http://127.0.0.1:${BARE}` },
    },
    // The accessibility and layout matrix, once per viewport.
    { name: "phone", testMatch: ["matrix.spec.ts", "home.spec.ts"], use: { baseURL: `http://127.0.0.1:${BARE}`, viewport: { width: 375, height: 812 } } },
    { name: "desktop", testMatch: ["matrix.spec.ts", "home.spec.ts"], use: { baseURL: `http://127.0.0.1:${BARE}`, viewport: { width: 1280, height: 900 } } },
    {
      name: "stub",
      // Saving a draft, the publish button, and publish / unpublish as the reader sees it.
      ...short(/ publish\.spec\.ts |v3 content editor|create an entry from a template/),
      testMatch: ["admin.spec.ts", "r10-admin-dashboard.spec.ts", "comments.spec.ts", "publish.spec.ts", "analytics-views.spec.ts", "philosopher-stub.spec.ts", "philosopher-article-type.spec.ts", "cards.spec.ts", "sefaria.spec.ts", "radius.spec.ts",
        // R6 G23: the CMS list, bulk actions, the entry editor and the media library (signed in with the stub).
        "admin-cms-list.spec.ts", "admin-cms-editor.spec.ts",
        // r10 E1: "How the site works" in the admin, and (E1_DRY_RUN=1) the runs the dry-run script left.
        "r10-admin-how.spec.ts"],
      use: { baseURL: `http://127.0.0.1:${STUB}` },
    },
  ],
  webServer: [
    {
      command: `npx next start -p ${BARE} -H 127.0.0.1`,
      url: `http://127.0.0.1:${BARE}/`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { ...BLANK },
    },
    {
      // Round 2: every philosopher item is a draft in the committed content, so the comment and publish specs have
      // no published post or article to work on. The stub server therefore gets its OWN build from the scratch copy,
      // in which the two E2E_PUBLISHED items (tests/e2e/published.ts, Yotam's real pieces) are flipped to published. Nothing
      // committed changes, and the bare server keeps testing exactly what ships. Bare `next build` (not npm run
      // build), so the prebuild never rewrites the committed public/search.json.
      command: `sh -c 'rm -rf "${scratch}" "${uploads}" ${stubDist} && cp -R content "${scratch}" && ${flip} && AUTH_SECRET= ADMIN_GITHUB_ID= NEXT_DIST_DIR=${stubDist} npx next build && E2E_STUB=1 NEXT_DIST_DIR=${stubDist} exec npx next start -p ${STUB} -H 127.0.0.1'`,
      url: `http://127.0.0.1:${STUB}/`,
      reuseExistingServer: false,
      timeout: 600_000,
      env: {
        ...BLANK,
        // E2E_STUB, ADMIN_GITHUB_ID and AUTH_SECRET reach `next start` only (above): the build itself runs like the
        // bare build, from the scratch content (CONTENT_DIR).
        ADMIN_GITHUB_ID: "1001",
        AUTH_SECRET: "e2e-dummy-secret-for-the-stub-server",
        CONTENT_DIR: scratch,
        UPLOAD_DIR: uploads,
        // Publishing promotes covers: into a scratch folder, never the real public/media.
        COVER_PUBLIC_DIR: path.join(root, ".e2e-media"),
      },
    },
  ],
});
