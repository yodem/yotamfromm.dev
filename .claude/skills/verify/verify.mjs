#!/usr/bin/env node
// verify.mjs: boot `next dev` in web/, open the changed pages headless, screenshot, fail on console errors.
// Usage: node .claude/skills/verify/verify.mjs [--base <ref>] [--routes /a,/b] [--out <dir>]
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, existsSync, realpathSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../..");
const web = path.join(repo, "web");

function args(argv) {
  const o = { base: null, routes: null, out: path.join(repo, ".verify-shots") };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--base" || k === "--routes" || k === "--out") {
      const v = argv[++i];
      if (v === undefined || v === "" || v.startsWith("--")) { console.error(`${k} needs a value`); process.exit(2); }
      if (k === "--base") o.base = v;
      else if (k === "--routes") o.routes = v;
      else o.out = path.resolve(v);
    } else { console.error(`unknown argument: ${k}`); process.exit(2); }
  }
  return o;
}

const git = (...a) => execFileSync("git", a, { cwd: repo, encoding: "utf8" });

function resolveBase(base) {
  if (base && base.startsWith("-")) { console.error(`invalid --base ref: ${base}`); process.exit(2); }
  for (const ref of base ? [base] : ["origin/main", "main"]) {
    try { git("rev-parse", "--verify", "--quiet", "--end-of-options", ref); return ref; } catch {}
  }
  return null;
}

// Map a changed repo path to a route, "/" for shared UI code, or null for nothing to open.
export function routeFor(file) {
  if (!file.startsWith("web/")) return null;
  const f = file.slice(4);
  const m = f.match(/^src\/app\/(?:(.*)\/)?page\.(tsx|ts|jsx|js|mdx)$/);
  if (m) {
    const all = (m[1] ?? "").split("/").filter(Boolean);
    // dynamic, catch-all, optional, parallel (@slot), intercepting ((.)x, (..)x, (...)x) and private (_x) segments have no plain URL
    if (all.some((s) => /\[|\]/.test(s) || s.startsWith("@") || s.startsWith("_") || /^(?:\(\.{1,3}\))+/.test(s) || s === "admin" || s === "api")) return { skip: file };
    const segs = all.filter((s) => !/^\(.*\)$/.test(s));
    return { route: "/" + segs.join("/") };
  }
  if (/^src\/app\/.*route\.(ts|js)$/.test(f)) return null;
  if (/^src\/(app|components|lib|styles)\/.*\.(tsx|ts|jsx|js|mdx|css)$/.test(f) || /^(messages|content)\//.test(f) || f === "DESIGN.md") return { route: "/" };
  return null;
}

// Injective route -> file stem: "/" is "_root"; every byte outside [A-Za-z0-9.-] becomes _XX (so "/" is _2f, "_" is _5f).
export function shotName(route) {
  if (route === "/") return "_root";
  return [...Buffer.from(route.slice(1), "utf8")]
    .map((b) => (/[A-Za-z0-9.-]/.test(String.fromCharCode(b)) && b < 0x80 ? String.fromCharCode(b) : "_" + b.toString(16).padStart(2, "0")))
    .join("");
}

function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.once("error", rej);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}

async function waitFor(url, ms, dead) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (dead()) return false;
    try { await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(2000) }); return true; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function main() {
  const opts = args(process.argv.slice(2));
  let routes = [];
  const skipped = [];
  if (opts.routes) {
    routes = opts.routes.split(",").map((r) => r.trim()).filter(Boolean);
    for (const r of routes) {
      if (!r.startsWith("/") || /%2e/i.test(r) || r.startsWith("//") || /[?#\\\s]/.test(r) || r.split("/").includes("..") || r.split("/").includes(".")) {
        console.error(`invalid route: ${r} (must start with a single /, no .., %2e, ?, #, // or whitespace)`);
        process.exit(2);
      }
    }
  } else {
    const base = resolveBase(opts.base);
    if (!base) { console.error("no base ref found; pass --base or --routes"); process.exit(2); }
    const files = new Set(git("diff", "--name-only", "-z", `${base}...HEAD`).split("\0").filter(Boolean));
    const st = git("status", "--porcelain", "-z").split("\0");
    for (let i = 0; i < st.length; i++) {
      const e = st[i];
      if (e.length < 4) continue;
      files.add(e.slice(3));
      if (e[0] === "R" || e[0] === "C" || e[1] === "R" || e[1] === "C") i++; // next entry is the rename/copy source
    }
    const set = new Set();
    for (const f of files) {
      const r = routeFor(f);
      if (!r) continue;
      if (r.skip) skipped.push(r.skip); else set.add(r.route);
    }
    routes = [...set].sort();
    console.log(`base ${base}: ${files.size} changed files -> ${routes.length} routes`);
  }
  if (skipped.length) console.log(`skipped (dynamic, admin or api; pass --routes): ${skipped.join(", ")}`);
  if (!routes.length) { console.log("no routes to open; nothing to verify"); process.exit(0); }

  if (!existsSync(path.join(web, "node_modules"))) { console.error("web/node_modules missing: run `npm ci` in web/ first"); process.exit(2); }
  const { chromium } = createRequire(path.join(web, "package.json"))("@playwright/test");

  mkdirSync(opts.out, { recursive: true });
  let origin = "", server = null, serverLog = "", browser = null;
  // Liveness is per child process, so a late exit from a killed attempt cannot mark the next one dead.
  const exited = (p) => p.exitCode !== null || p.signalCode !== null;
  const groupAlive = (pid) => { try { process.kill(-pid, 0); return true; } catch { return false; } };
  // SIGTERM the dev server's process group; if any of it is still alive after 5s, SIGKILL the group.
  async function stop() {
    const p = server;
    if (!p) return;
    if (groupAlive(p.pid)) {
      try { process.kill(-p.pid, "SIGTERM"); } catch {}
      for (let i = 0; i < 50 && groupAlive(p.pid); i++) await new Promise((r) => setTimeout(r, 100));
      if (groupAlive(p.pid)) { try { process.kill(-p.pid, "SIGKILL"); } catch {} }
    }
    p.stdout.destroy(); p.stderr.destroy();
  }
  // sync backstop (exit handlers cannot await): kill the group outright if it still lives
  process.on("exit", () => { if (server && groupAlive(server.pid)) { try { process.kill(-server.pid, "SIGKILL"); } catch {} } });
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.once(sig, async () => {
      await browser?.close().catch(() => {});
      await stop();
      process.exit(130);
    });
  }

  // The free-port probe is racy: if `next dev` loses the port (EADDRINUSE), retry with a fresh one.
  let started = false;
  for (let attempt = 0; attempt < 3 && !started; attempt++) {
    const port = await freePort();
    origin = `http://127.0.0.1:${port}`;
    serverLog = "";
    const proc = spawn("npx", ["next", "dev", "-p", String(port), "-H", "127.0.0.1"], { cwd: web, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    server = proc;
    for (const s of [proc.stdout, proc.stderr]) s.on("data", (d) => { serverLog = (serverLog + d).slice(-4000); });
    started = (await waitFor(`${origin}/`, 120_000, () => exited(proc))) && !exited(proc);
    if (!started) {
      const inUse = /EADDRINUSE/.test(serverLog);
      await stop();
      if (!inUse) break;
      console.error(`port ${port} was taken; retrying`);
    }
  }

  let failures = 0;
  try {
    if (!started) {
      console.error(`dev server did not start on ${origin}\n${serverLog}`);
      process.exitCode = 2;
    } else {
      browser = await chromium.launch();
      try {
      for (const width of [1280, 375]) {
        const ctx = await browser.newContext({ viewport: { width, height: width === 1280 ? 900 : 812 } });
        try {
        for (const route of routes) {
          const page = await ctx.newPage();
          try {
          const errs = [];
          page.on("console", (m) => { if (m.type() === "error") errs.push(`console: ${m.text()}`); });
          page.on("pageerror", (e) => errs.push(`pageerror: ${e.message}`));
          page.on("requestfailed", (r) => {
            const why = r.failure()?.errorText ?? "";
            // HMR socket drops and canceled requests (net::ERR_ABORTED) are dev-server noise, not page faults
            if (!r.url().startsWith(origin) || r.url().includes("/_next/webpack-hmr") || why.includes("ERR_ABORTED")) return;
            errs.push(`requestfailed: ${r.url()} ${why}`);
          });
          let status = 0;
          try {
            if (new URL(route, origin).origin !== origin) throw new Error(`route leaves origin: ${route}`);
            const resp = await page.goto(origin + route, { waitUntil: "load", timeout: 90_000 });
            status = resp?.status() ?? 0;
          // bounded settle so hydration (and its console errors) finishes; never a hang on HMR's open socket
          await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
          } catch (e) { errs.push(`goto: ${e.message.split("\n")[0]}`); }
          const name = `${shotName(route)}-${width}.png`;
          const shot = path.resolve(opts.out, name);
          try {
            if (path.dirname(shot) !== opts.out) throw new Error("screenshot path escapes --out");
            await page.screenshot({ path: shot, fullPage: true, caret: "initial" }); // "hide" injects styles that race hydration
          } catch (e) { errs.push(`screenshot: ${e.message.split("\n")[0]}`); }
          if (status < 200 || status >= 300) errs.push(`status ${status}`);
          console.log(`${errs.length ? "FAIL" : "ok  "} ${route} @${width} -> ${name}`);
          for (const e of errs) console.log(`     ${e}`);
          if (errs.length) failures++;
          } finally {
            await page.close().catch(() => {});
          }
        }
        } finally {
          await ctx.close().catch(() => {});
        }
      }
      } finally {
        await browser.close().catch(() => {});
        browser = null;
      }
      console.log(failures ? `${failures} page view(s) with errors; screenshots in ${opts.out}` : `clean; screenshots in ${opts.out}`);
      if (failures) process.exitCode = 1;
    }
  } finally {
    await stop();
  }
}

// Run only when executed directly, so tests can import routeFor and shotName.
const isMain = (() => {
  if (!process.argv[1]) return false;
  const self = import.meta.url;
  if (self === pathToFileURL(path.resolve(process.argv[1])).href) return true;
  try { return self === pathToFileURL(realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (isMain) await main();
