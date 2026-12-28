#!/usr/bin/env node
// Local draft preview: build and serve the site WITH Yotam's unpublished drafts, each marked "טיוטה — לא פורסם",
// and with every local stand-in on, so comments, the newsletter and the admin panel work without any key:
//   PREVIEW_DRAFTS=1   drafts on the pages and in the /search page (never in RSS, sitemap, search.json or the digest)
//   E2E_STUB=1         stub mailer (nothing leaves the machine), in-memory PGlite database, stub sign-in
//   ADMIN_GITHUB_ID=1001  the stub user 1001 is the admin
// Builds into .next-preview (its own folder, so Playwright's .next is untouched) and serves http://127.0.0.1:4400.
//   npm run preview:drafts              build, then start
//   npm run preview:drafts -- --no-build  start the last preview build
// Refuses to run on Vercel. Comments and subscribers live in memory and vanish on restart; editor saves go to the
// real content/items files (that is the point of a local editor).
import { spawn } from "node:child_process";

if (process.env.VERCEL) {
  console.error("preview:drafts is local only; VERCEL is set, refusing.");
  process.exit(2);
}
const PORT = process.env.PREVIEW_PORT || "4400";
const env = {
  ...process.env,
  PREVIEW_DRAFTS: "1",
  E2E_STUB: "1",
  ADMIN_GITHUB_ID: "1001",
  AUTH_SECRET: process.env.AUTH_SECRET || "local-draft-preview-not-a-secret",
  SITE_URL: `http://127.0.0.1:${PORT}`,
  NEXT_DIST_DIR: ".next-preview",
  RESEND_API_KEY: "", // never a real mail from the preview
  DATABASE_URL: "", // never a real database from the preview
};
delete env.VERCEL;

const run = (cmd, args) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: "inherit", env });
    child.on("close", (code) => resolve(code ?? 1));
  });

if (!process.argv.includes("--no-build")) {
  const code = await run("npm", ["run", "build"]);
  if (code !== 0) process.exit(code);
}
console.log(`\nDraft preview: http://127.0.0.1:${PORT}/  (admin: /api/auth/signin/ → stub provider, user id 1001)\n`);
process.exit(await run("npx", ["next", "start", "-p", PORT, "-H", "127.0.0.1"]));
