import { defineConfig } from "@playwright/test";
import { BLANK } from "./playwright.config";

// The layout gate of /content publish-check (scripts/content/pipeline.mjs): one draft, built WITH drafts
// (PREVIEW_DRAFTS=1, its own dist folder so the e2e and preview builds stay untouched), checked at phone and desktop
// width for side overflow and serious axe violations. LAYOUT_ITEM=<mode>/<slug> names the item. One run at a time:
// the build wipes .next-layout, so pipeline.mjs holds a lock (.next-layout.lock) around it.
//   LAYOUT_ITEM=together/kant-songs-gadfly-chorus npx playwright test -c playwright.layout.config.ts
const PORT = Number(process.env.LAYOUT_PORT ?? 4419);

export default defineConfig({
  testDir: "tests/layout",
  timeout: 30_000,
  reporter: "line",
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `sh -c 'rm -rf .next-layout && npx next build && exec npx next start -p ${PORT} -H 127.0.0.1'`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 600_000,
    // CONTENT_DIR passes through so the server builds from the same content the spec's workers read.
    env: { ...BLANK, CONTENT_DIR: process.env.CONTENT_DIR ?? "", PREVIEW_DRAFTS: "1", NEXT_DIST_DIR: ".next-layout" },
  },
});
