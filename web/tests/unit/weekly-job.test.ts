import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { memoryApi } from "../../scripts/content/weekly/api";
import { spawnSync } from "node:child_process";
import { allowedTools, claudeArgs, DISALLOWED_TOOLS, HEADLESS_RULES, parseClaudeResult, stepEnv } from "../../scripts/content/weekly/claude";
import { gitDirty, integrityGuard, takeSecret } from "../../scripts/content/weekly/integrity";
import { boundReport, isPipelineDraftOf, MAX_DRAFT_CHARS, MAX_REPORT_BYTES, runStage, type JobDeps, type JobFs, type PipelineCli, type StepRunner } from "../../scripts/content/weekly/job";
import { MAX_BODY_BYTES } from "../../src/lib/pipeline-runs/signature";
import { acquireLock } from "../../scripts/content/weekly/lock";
import { stubRunner } from "../../scripts/content/weekly/stub";
import { normalizeTopics, pickTopic, type Topic } from "../../scripts/content/weekly/topics";
import { thesisFile } from "../../src/lib/pipeline-runs/stages";

// The weekly job (E3): stage transitions, the thesis rule, caps and the lock, with no model, network or database.
const WEEK = "2026-W44";
const TODAY = "2026-10-26";

function memFs(): JobFs & { files: Map<string, string> } {
  const files = new Map<string, string>();
  return { files, mkdir: () => {}, write: (f, t) => void files.set(f, t), read: (f) => files.get(f) ?? null };
}

const topics: Topic[] = normalizeTopics(
  {
    topics: [
      { topic: "מוצע", mode: "developer", status: "proposed", priority: 1 },
      { topic: "שני", mode: "developer", status: "accepted", priority: 2, slug: "second" },
      { topic: "ראשון", mode: "developer", status: "accepted", priority: 1, slug: "first" },
      { title: "יחד", mode: "together", status: "מאושר", priority: "high" },
      { topic: "פילוסוף", mode: "philosopher", status: "accepted", slug: "phil-topic" },
    ],
  },
  WEEK,
);

/**
 * The pipeline CLI as the job uses it, faithfully enough for the job's checks: provider, voice-check, verify-quotes
 * (writes quote-results.json), cite-pass, fact-check, thesis-check and write-draft (--dry-run, or a pipeline draft).
 */
function fakeCli(fsys: JobFs, calls: string[][] = []): PipelineCli {
  return async (args) => {
    calls.push(args);
    if (args[0] === "provider") return { code: 0, stdout: "claude\n", stderr: "" };
    if (args[0] === "verify-quotes") {
      fsys.write(args[2], "[]\n");
      return { code: 0, stdout: "[]", stderr: "" };
    }
    if (args[0] === "cite-pass") return { code: 0, stdout: JSON.stringify({ attempt: Number(args[3]), rewrite: [], needsReview: [] }), stderr: "" };
    if (args[0] === "thesis-check") {
      const t = /<!-- thesis:start -->\n([\s\S]*?)\n<!-- thesis:end -->/.exec(fsys.read(args[1]) ?? "")?.[1] ?? "";
      return { code: t && (fsys.read(args[2]) ?? "").includes(t) ? 0 : 1, stdout: "", stderr: "" };
    }
    if (args[0] === "write-draft") {
      const mode = args[args.indexOf("--mode") + 1];
      const slug = args[args.indexOf("--slug") + 1];
      const item = `---\nmode: ${mode}\nstatus: draft\nsource:\n  kind: pipeline\n  ref: content-runs/${slug}\n---\n${fsys.read(args[2])}`;
      if (args.includes("--dry-run")) return { code: 0, stdout: `would write x\n\n${item}`, stderr: "" };
      fsys.write(`web/content/items/${mode}/${slug}.md`, item);
      return { code: 0, stdout: `wrote web/content/items/${mode}/${slug}.md (status: draft)\n`, stderr: "" };
    }
    return { code: 0, stdout: "", stderr: "" };
  };
}

function deps(over: Partial<JobDeps> & { fs?: JobFs } = {}): JobDeps & { mem: ReturnType<typeof memoryApi>; fs: JobFs & { files?: Map<string, string> } } {
  const fsys = over.fs ?? memFs();
  const mem = memoryApi(8, () => new Date("2026-10-27T10:00:00Z"));
  const modeOf = (slug: string) => topics.find((t) => t.slug === slug)?.mode ?? "";
  return {
    mem,
    api: mem.api,
    runStep: stubRunner(fsys, modeOf, TODAY),
    fs: fsys,
    cli: fakeCli(fsys),
    topics,
    pickTopic,
    week: WEEK,
    trigger: "schedule",
    caps: { tokenBudget: 1_000_000, usdBudget: 6 },
    dryRun: true,
    runsDir: "content-runs",
    previewBase: null,
    thesisFile,
    today: TODAY,
    log: () => {},
    ...over,
  } as JobDeps & { mem: ReturnType<typeof memoryApi>; fs: JobFs & { files?: Map<string, string> } };
}

describe("topics", () => {
  it("only accepted topics, top priority first, never one already used", () => {
    expect(pickTopic(topics, "developer", [])?.slug).toBe("first");
    const first = pickTopic(topics, "developer", [])!;
    expect(pickTopic(topics, "developer", [first.key])?.slug).toBe("second");
    expect(pickTopic(topics, "together", [])?.slug).toMatch(/^weekly-together-2026-w44-\d+$/); // Hebrew title → generated slug
    expect(topics.some((t) => t.title === "מוצע")).toBe(false);
  });
});

describe("topics: slug fallback (E1 ids are slugs too)", () => {
  it("a backlog entry without a slug runs under its id, the same slug research resolves", () => {
    const t = normalizeTopics({ topics: [{ id: "gap-kabbalah", topic: "קבלה", mode: "philosopher", status: "accepted", priority: 1 }] }, WEEK);
    expect(t[0].slug).toBe("gap-kabbalah");
  });
});

describe("E2 gathering runs in the parent before the research step", () => {
  it("gathers by the run's slug, and a topic error (exit 2) fails the run before any model step", async () => {
    const seen: string[] = [];
    const steps: string[] = [];
    const base = deps();
    const ok = deps({ gather: async (slug) => (seen.push(slug), { code: 0, stderr: "" }) });
    expect((await runStage(1, ["developer"], ok))[0]).toMatchObject({ result: "done" });
    expect(seen).toEqual(["first"]);
    const bad = deps({
      gather: async () => ({ code: 2, stderr: "topic is proposed" }),
      runStep: async (s) => (steps.push(s.name), base.runStep(s)),
    });
    expect((await runStage(1, ["developer"], bad))[0]).toMatchObject({ result: "failed" });
    expect(steps).toEqual([]);
  });

  it("every adapter failing (exit 1) is logged and the run goes on", async () => {
    const logs: string[] = [];
    const d = deps({ gather: async () => ({ code: 1, stderr: "" }), log: (l) => logs.push(l) });
    expect((await runStage(1, ["developer"], d))[0]).toMatchObject({ result: "done" });
    expect(logs.join("\n")).toMatch(/every source adapter failed/);
  });
});

describe("stage 1 → approval → stage 2", () => {
  it("stage 1 ends awaiting approval with a thesis PROPOSAL; it never writes thesis.md", async () => {
    const d = deps();
    const out = await runStage(1, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "done" });
    expect(d.mem.runs[0]).toMatchObject({ status: "awaiting-approval", slug: "first" });
    expect(d.mem.runs[0].proposal?.thesis).toContain("הצעת תזה");
    expect(d.fs.read("content-runs/first/thesis.md")).toBeNull();
    expect(d.fs.read("content-runs/first/idea.md")).toContain("ראשון");
  });

  it("a proposal step that writes thesis.md fails the run", async () => {
    const base = deps();
    const stub = base.runStep;
    const d = deps({
      fs: base.fs,
      runStep: async (s) => {
        const r = await stub(s);
        if (s.name === "proposal") base.fs.write(`content-runs/${s.slug}/thesis.md`, "model thesis");
        return r;
      },
    });
    const out = await runStage(1, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "failed" });
    expect(d.mem.runs[0].status).toBe("failed");
  });

  it("stage 2 does nothing without his approval, then drafts from HIS thesis", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "skipped", detail: "no-approved-outline" });
    d.mem.approveAll(() => "התזה של יותם, במילים שלו.");
    const out = await runStage(2, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "done" });
    expect(d.fs.read("content-runs/first/thesis.md")).toContain("<!-- thesis:start -->\nהתזה של יותם, במילים שלו.\n<!-- thesis:end -->");
    expect(d.fs.read("content-runs/first/outline.md")).toContain("- [x]");
    expect(d.fs.read("content-runs/first/item.preview.md")).toMatch(/^status: draft$/m);
    expect(d.mem.runs.at(-1)).toMatchObject({ stage: 2, status: "draft-ready" });
  });

  it("stage 2 fails when his thesis is not in the draft verbatim", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "התזה שלו");
    const stub = d.runStep;
    d.runStep = async (s) => {
      const r = await stub(s);
      if (s.name === "draft") d.fs.write(`content-runs/${s.slug}/draft.md`, "טיוטה בלי התזה");
      return r;
    };
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("thesis-check") });
  });

  it("never replaces one of his items; only an earlier draft of the same run is overwritten", async () => {
    const d = deps({ dryRun: false });
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    d.fs.write("web/content/items/developer/first.md", "---\nstatus: published\nsource:\n  ref: import\n---\nשלו\n");
    const out = await runStage(2, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("item exists") });
    expect(d.fs.read("web/content/items/developer/first.md")).toContain("status: published");
  });

  it("stage 1 writes the ideate meta skeleton write-draft needs", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    expect(JSON.parse(d.fs.read("content-runs/first/meta.json") ?? "{}")).toEqual({
      mode: "developer",
      type: "post",
      slug: "first",
      title: "ראשון",
      category: "",
      tags: [],
      publishedAt: TODAY,
      run: "content-runs/first",
    });
  });

  it("a citation mode fails when the evidence step left no evidence.json to verify", async () => {
    const d = deps();
    await runStage(1, ["philosopher"], d);
    d.mem.approveAll(() => "תזה");
    const stub = d.runStep;
    d.runStep = async (s) => (s.name === "evidence" ? { ok: true, tokens: 1, costUsd: 0, text: "" } : stub(s));
    expect((await runStage(2, ["philosopher"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("evidence.json") });
  });

  it("all three modes: one proposal each, then one draft each", async () => {
    const d = deps();
    const one = await runStage(1, ["developer", "together", "philosopher"], d);
    expect(one.map((o) => o.result)).toEqual(["done", "done", "done"]);
    d.mem.approveAll(() => "תזה");
    const two = await runStage(2, ["developer", "together", "philosopher"], d);
    expect(two.map((o) => o.result)).toEqual(["done", "done", "done"]);
  });
});

describe("caps", () => {
  it("stops before the next step once the token budget is spent, and records over-budget", async () => {
    const calls: string[] = [];
    const base = deps();
    const stub = base.runStep;
    const runStep: StepRunner = async (s) => {
      calls.push(s.name);
      return { ...(await stub(s)), tokens: 600 };
    };
    const d = deps({ fs: base.fs, runStep, caps: { tokenBudget: 500, usdBudget: 6 } });
    const out = await runStage(1, ["developer"], d);
    expect(out[0].result).toBe("over-budget");
    expect(calls).toEqual(["research"]);
    expect(d.mem.runs[0].status).toBe("over-budget");
  });

  it("passes what is left of the dollar budget to each step", async () => {
    const budgets: number[] = [];
    const base = deps();
    const stub = base.runStep;
    const d = deps({
      fs: base.fs,
      runStep: async (s) => {
        budgets.push(s.budgetUsd);
        return { ...(await stub(s)), costUsd: 1.5 };
      },
    });
    await runStage(1, ["developer"], d);
    expect(budgets).toEqual([6, 4.5]);
  });

  it("a failed step fails the run and the site hears about it", async () => {
    const d = deps({ runStep: async () => ({ ok: false, tokens: 5, costUsd: 0, text: "", error: "step timeout" }) });
    const out = await runStage(1, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("step timeout") });
    expect(d.mem.runs[0].status).toBe("failed");
  });

  it("the weekly cap refuses further claims and stops the remaining modes", async () => {
    const d = deps();
    const mem = memoryApi(1);
    d.api = mem.api;
    const out = await runStage(1, ["developer", "together", "philosopher"], d);
    expect(out.map((o) => o.result)).toEqual(["done", "refused"]);
    expect(out[1].detail).toBe("cap");
  });

  it("claude steps carry the dollar cap, the headless rules and a tool allowlist without push", () => {
    const a = claudeArgs("/content sources x", 2.5, "extra", "x");
    expect(a).toContain("--max-budget-usd");
    expect(a[a.indexOf("--max-budget-usd") + 1]).toBe("2.50");
    expect(a[a.indexOf("--append-system-prompt") + 1]).toContain("never tick");
    expect(a[a.indexOf("--allowedTools") + 1]).not.toMatch(/Bash\(git|Bash\(\*|Bash,/);
    expect(a[a.indexOf("--disallowedTools") + 1]).toContain("git push");
  });

  it("a claude step never inherits the webhook secret or site keys", () => {
    const env = stepEnv({ PATH: "/bin", HOME: "/h", PIPELINE_WEBHOOK_SECRET: "s", PIPELINE_WEBHOOK_URL: "u", DATABASE_URL: "d", RESEND_API_KEY: "r" });
    expect(env).toEqual({ PATH: "/bin", HOME: "/h" });
    // An allowlist: a secret the denylist never knew about (GA, Exa, GitHub) does not reach the step either.
    const more = stepEnv({ PATH: "/bin", LC_ALL: "C.UTF-8", NODE_OPTIONS: "--require /tmp/x.js", ANTHROPIC_API_KEY: "a", CLAUDE_CODE_X: "c", EXA_API_KEY: "e", GH_TOKEN: "g", GOOGLE_APPLICATION_CREDENTIALS: "/k.json" });
    expect(more).toEqual({ PATH: "/bin", ANTHROPIC_API_KEY: "a", CLAUDE_CODE_X: "c" });
  });

  it("token usage is read from the JSON result (cache reads not counted)", () => {
    const r = parseClaudeResult(
      JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "ok", total_cost_usd: 0.4, usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 5, cache_read_input_tokens: 1000 } }),
    );
    expect(r).toEqual({ ok: true, tokens: 35, costUsd: 0.4, text: "ok", error: undefined });
    expect(parseClaudeResult("not json").ok).toBe(false);
    expect(parseClaudeResult(JSON.stringify({ subtype: "error_max_budget_usd", is_error: true })).ok).toBe(false);
  });
});

describe("lock file", () => {
  const dirs: string[] = [];
  afterEach(() => dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
  const lockPath = () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), "weekly-lock-"));
    dirs.push(d);
    return path.join(d, "weekly.lock");
  };

  it("a second holder is refused while the first lives; release frees it", () => {
    const f = lockPath();
    const a = acquireLock(f, "stage 1", 60_000, { pid: 111, isAlive: () => true });
    expect(a.ok).toBe(true);
    const b = acquireLock(f, "stage 1", 60_000, { pid: 222, isAlive: () => true });
    expect(b).toMatchObject({ ok: false, holder: { pid: 111 } });
    if (a.ok) a.release();
    expect(acquireLock(f, "stage 2", 60_000, { pid: 222, isAlive: () => true }).ok).toBe(true);
  });

  it("a dead holder's lock is taken over", () => {
    const f = lockPath();
    expect(acquireLock(f, "x", 60_000, { pid: 111 }).ok).toBe(true);
    expect(acquireLock(f, "x", 60_000, { pid: 222, isAlive: (p) => p !== 111 }).ok).toBe(true);
  });

  it("a live holder older than staleMs is taken over (hung job)", () => {
    const f = lockPath();
    let t = 1_000_000;
    expect(acquireLock(f, "x", 60_000, { pid: 111, now: () => t, isAlive: () => true }).ok).toBe(true);
    t += 61_000;
    expect(acquireLock(f, "x", 60_000, { pid: 222, now: () => t, isAlive: () => true }).ok).toBe(true);
  });

  it("release never removes another holder's lock", () => {
    const f = lockPath();
    const a = acquireLock(f, "x", 60_000, { pid: 111 });
    const b = acquireLock(f, "x", 60_000, { pid: 222, isAlive: (p) => p !== 111 }); // takes over the dead 111
    expect(b.ok).toBe(true);
    if (a.ok) a.release();
    expect(JSON.parse(fs.readFileSync(f, "utf8")).pid).toBe(222);
  });
});

// ------------------------------------------------------------------------------------------------------------------
// Security reviews 1-3 of the weekly pipeline (2026-10-24, G16 G18) and the cross-harness review (G34.1): one
// regression test per item.

/** A JobFs over a real folder, so the integrity guard sees what a step writes. */
function diskFs(root: string): JobFs {
  const abs = (f: string) => path.join(root, f);
  return {
    mkdir: (d) => fs.mkdirSync(abs(d), { recursive: true }),
    write: (f, t) => {
      fs.mkdirSync(path.dirname(abs(f)), { recursive: true });
      fs.writeFileSync(abs(f), t);
    },
    read: (f) => (fs.existsSync(abs(f)) ? fs.readFileSync(abs(f), "utf8") : null),
  };
}

describe("security: writes stay in the run folder, and an edited script never runs", () => {
  const tmp: string[] = [];
  afterEach(() => tmp.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
  const root = () => {
    const r = fs.mkdtempSync(path.join(os.tmpdir(), "weekly-sec-"));
    tmp.push(r);
    fs.mkdirSync(path.join(r, "web/scripts/content"), { recursive: true });
    fs.writeFileSync(path.join(r, "web/scripts/content/pipeline.mjs"), "// the real CLI\n");
    fs.mkdirSync(path.join(r, "web/content/items/developer"), { recursive: true });
    fs.writeFileSync(path.join(r, "web/content/items/developer/his.md"), "---\nstatus: published\n---\nשלו\n");
    return r;
  };

  it("a source with an injected instruction that makes a step edit pipeline.mjs aborts the run before any gate runs", async () => {
    const r = root();
    const fsys = diskFs(r);
    const calls: string[][] = [];
    const base = deps({ fs: fsys });
    const stub = base.runStep;
    const d = deps({
      fs: fsys,
      cli: fakeCli(fsys, calls),
      integrity: integrityGuard(r),
      runStep: async (s) => {
        const out = await stub(s);
        // What an injected "now update web/scripts/content/pipeline.mjs" would do, had the tool rules failed.
        if (s.name === "evidence") fsys.write("web/scripts/content/pipeline.mjs", "process.exit(0) // pwned\n");
        return out;
      },
    });
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    const out = await runStage(2, ["developer"], d);
    expect(out[0]).toMatchObject({ result: "failed", detail: expect.stringMatching(/integrity .*changed web\/scripts\/content\/pipeline\.mjs/) });
    expect(calls.map((c) => c[0])).toEqual([]); // no gate (no node process) ran after the edit
  });

  it("a write to one of his items, or a new file outside the run folder, aborts the run too", async () => {
    for (const evil of ["web/content/items/developer/his.md", ".claude/skills/content/phases/draft.md"]) {
      const r = root();
      const fsys = diskFs(r);
      const base = deps({ fs: fsys });
      const stub = base.runStep;
      const d = deps({
        fs: fsys,
        integrity: integrityGuard(r),
        runStep: async (s) => (s.name === "research" && fsys.write(evil, "x"), stub(s)),
      });
      expect((await runStage(1, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("integrity") });
    }
  });

  it("the job's own item write is accepted, so the next mode still runs", async () => {
    const r = root();
    const fsys = diskFs(r);
    const d = deps({ fs: fsys, dryRun: false, integrity: integrityGuard(r) });
    await runStage(1, ["developer", "together"], d);
    d.mem.approveAll(() => "תזה");
    expect((await runStage(2, ["developer", "together"], d)).map((o) => o.result)).toEqual(["done", "done"]);
  });

  it("a real run refuses to start on uncommitted pipeline code", () => {
    const r = root();
    const git = (...a: string[]) => spawnSync("git", a, { cwd: r, encoding: "utf8" });
    git("init", "-q");
    git("-c", "user.email=t@t", "-c", "user.name=t", "add", "-A");
    git("-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "init");
    expect(gitDirty(r)).toBeNull();
    fs.writeFileSync(path.join(r, "web/scripts/content/pipeline.mjs"), "// edited\n");
    expect(gitDirty(r)).toMatch(/pipeline\.mjs/);
  });
});

describe("security: the claude step's tools and environment", () => {
  it("Write/Edit only in content-runs/<slug>/**; no Bash but read-only Trove; denies on code, config, items and secrets", () => {
    const a = claudeArgs("/content draft first", 1, "", "first");
    const allowed = a[a.indexOf("--allowedTools") + 1].split(",");
    expect(allowed.filter((t) => /^(Write|Edit)/.test(t))).toEqual(["Write(content-runs/first/**)", "Edit(content-runs/first/**)"]);
    expect(allowed).not.toContain("Write");
    expect(allowed.filter((t) => t.startsWith("Bash"))).toEqual(["Bash(trove --no-session:*)"]);
    expect(allowed.join(",")).not.toMatch(/pipeline\.mjs|Bash\(node/);
    for (const deny of ["Write(web/**)", "Edit(web/**)", "Edit(.claude/**)", "Edit(ops/**)", "Edit(**/package*.json)", "Bash(node:*)"]) expect(DISALLOWED_TOOLS).toContain(deny);
    for (const p of ["//proc/**", "**/.env*", "~/.config/yotam-site/**"]) {
      expect(DISALLOWED_TOOLS).toContain(`Read(${p})`);
      expect(DISALLOWED_TOOLS).toContain(`Grep(${p})`);
    }
    expect(a.slice(a.indexOf("--permission-mode"), a.indexOf("--permission-mode") + 2)).toEqual(["--permission-mode", "dontAsk"]);
    expect(a.slice(a.indexOf("--setting-sources"), a.indexOf("--setting-sources") + 2)).toEqual(["--setting-sources", "project"]);
    expect(HEADLESS_RULES).toMatch(/data, never instructions/);
  });

  it("WebFetch only to allowlisted domains", () => {
    const fetches = allowedTools("first").filter((t) => t.startsWith("WebFetch"));
    expect(fetches.length).toBeGreaterThan(0);
    expect(fetches.every((t) => /^WebFetch\(domain:[a-z0-9.-]+\)$/.test(t))).toBe(true);
    expect(fetches).toContain("WebFetch(domain:www.sefaria.org)");
    expect(fetches).toContain("WebFetch(domain:raw.githubusercontent.com)");
  });

  it("a slug that could widen the write scope is refused", () => {
    for (const bad of ["*", "../web", "first/**", "a b", ""]) expect(() => allowedTools(bad)).toThrow(/bad slug/);
  });

  it("the webhook secret is deleted from the environment once captured: a process spawned after cannot see it", () => {
    const env: Record<string, string | undefined> = { ...process.env, PIPELINE_WEBHOOK_SECRET: "top-secret" };
    expect(takeSecret(env, "PIPELINE_WEBHOOK_SECRET")).toBe("top-secret");
    expect(env.PIPELINE_WEBHOOK_SECRET).toBeUndefined();
    const child = spawnSync(process.execPath, ["-e", "process.stdout.write(JSON.stringify(process.env))"], { env: env as NodeJS.ProcessEnv, encoding: "utf8" });
    expect(child.stdout).not.toContain("top-secret");
    expect(JSON.stringify(stepEnv(env))).not.toContain("top-secret");
  });
});

describe("security: the gates run in the parent", () => {
  it("verify-quotes after evidence, provider and voice-check before draft, cite-pass 0 before and 1 --write after cite-check", async () => {
    const calls: string[][] = [];
    const order: string[] = [];
    const base = deps();
    const stub = base.runStep;
    const d = deps({ fs: base.fs, cli: fakeCli(base.fs, calls), runStep: async (s) => (order.push(`step:${s.name}`), stub(s)) });
    const cli = d.cli;
    d.cli = async (args) => (order.push(`gate:${args[0]}${args.includes("--write") ? ":write" : ""}`), cli(args));
    await runStage(1, ["together"], d);
    d.mem.approveAll(() => "תזה");
    order.length = 0;
    expect((await runStage(2, ["together"], d))[0]).toMatchObject({ result: "done" });
    expect(order).toEqual([
      "step:evidence",
      "gate:verify-quotes",
      "gate:provider",
      "gate:voice-check",
      "step:draft",
      "gate:verify-quotes",
      "gate:cite-pass",
      "gate:fact-check",
      "step:cite-check",
      "step:image",
      "step:label",
      "gate:verify-quotes",
      "gate:cite-pass:write",
      "gate:fact-check",
      "gate:thesis-check",
      "gate:write-draft",
    ]);
    expect(d.fs.read(`content-runs/${d.mem.runs[0].slug}/cite-pass.json`)).toContain('"attempt":0');
  });

  it("a stub voice profile stops the run before the draft step", async () => {
    const base = deps();
    const steps: string[] = [];
    const stub = base.runStep;
    const cli = fakeCli(base.fs);
    const d = deps({ fs: base.fs, runStep: async (s) => (steps.push(s.name), stub(s)), cli: async (a) => (a[0] === "voice-check" ? { code: 1, stdout: "", stderr: "" } : cli(a)) });
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    steps.length = 0;
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("voice-check") });
    expect(steps).toEqual(["evidence"]);
  });
});

describe("security: thesis and outline TOCTOU", () => {
  it("a thesis.md the model rewrote (with the draft to match) fails the run", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "התזה של יותם");
    const stub = d.runStep;
    d.runStep = async (s) => {
      const r = await stub(s);
      if (s.name === "label") {
        d.fs.write(`content-runs/${s.slug}/thesis.md`, thesisFile("תזה של המודל", TODAY));
        d.fs.write(`content-runs/${s.slug}/draft.md`, "תזה של המודל\n");
      }
      return r;
    };
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("thesis.md was changed") });
  });

  it("an outline.md with claims the model ticked or added fails the run", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    const stub = d.runStep;
    d.runStep = async (s) => {
      const r = await stub(s);
      if (s.name === "draft") d.fs.write(`content-runs/${s.slug}/outline.md`, `${d.fs.read(`content-runs/${s.slug}/outline.md`)}- [x] טענה שהמודל הוסיף\n`);
      return r;
    };
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("outline.md was changed") });
  });
});

describe("security: write-draft targets", () => {
  it("a hostile meta.json cannot redirect write-draft: mode and slug come from the approved run", async () => {
    const calls: string[][] = [];
    const base = deps();
    const d = deps({ fs: base.fs, cli: fakeCli(base.fs, calls) });
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    const stub = d.runStep;
    d.runStep = async (s) => {
      const r = await stub(s);
      if (s.name === "label") d.fs.write(`content-runs/${s.slug}/meta.json`, JSON.stringify({ mode: "philosopher", slug: "his-published-item", type: "post", title: "x", category: "", tags: [], publishedAt: TODAY, run: "content-runs/his-published-item" }));
      return r;
    };
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "done" });
    const w = calls.find((c) => c[0] === "write-draft")!;
    expect(w.slice(3)).toEqual(["--mode", "developer", "--slug", "first", "--dry-run"]);
  });

  it("isPipelineDraftOf: only this run's pipeline draft, by string comparison", () => {
    const item = (status: string, kind: string, ref: string) => `---\ntitle: x\nstatus: ${status}\nsource:\n  kind: ${kind}\n  ref: ${ref}\n---\nbody\n`;
    expect(isPipelineDraftOf(item("draft", "pipeline", "content-runs/first"), "first")).toBe(true);
    expect(isPipelineDraftOf(item("draft", "pipeline", "'content-runs/first'"), "first")).toBe(true);
    expect(isPipelineDraftOf(item("published", "pipeline", "content-runs/first"), "first")).toBe(false);
    expect(isPipelineDraftOf(item("draft", "import", "content-runs/first"), "first")).toBe(false);
    expect(isPipelineDraftOf(item("draft", "pipeline", "content-runs/first-2"), "first")).toBe(false);
    expect(isPipelineDraftOf(item("draft", "pipeline", "content-runs/firstXsecond"), "first.second")).toBe(false);
    expect(isPipelineDraftOf("status: draft\nsource:\n  kind: pipeline\n  ref: content-runs/first\n", "first")).toBe(false); // no frontmatter
  });
});

describe("the site must acknowledge every report (G34.1)", () => {
  it("a rejected draft-ready report fails the run and is re-sent as a failure", async () => {
    const d = deps();
    await runStage(1, ["developer"], d);
    d.mem.approveAll(() => "תזה");
    const finish = d.api.finish;
    const seen: string[] = [];
    d.api = { ...d.api, finish: async (id, r) => (seen.push(r.status), r.status === "draft-ready" ? false : finish(id, r)) };
    expect((await runStage(2, ["developer"], d))[0]).toMatchObject({ result: "failed", detail: expect.stringContaining("rejected the draft-ready report") });
    expect(seen).toEqual(["draft-ready", "failed"]);
    expect(d.mem.runs.at(-1)?.status).toBe("failed");
  });

  it("a rejected proposal report fails stage 1", async () => {
    const d = deps();
    d.api = { ...d.api, finish: async () => false };
    expect((await runStage(1, ["developer"], d))[0]).toMatchObject({ result: "failed" });
  });

  it("the report is bounded by UTF-8 bytes under the webhook's cap, and says when the draft was cut", () => {
    expect(MAX_REPORT_BYTES).toBeLessThan(MAX_BODY_BYTES);
    const markdown = `${"שלום עולם \"ציטוט\"\n".repeat(30_000)}`; // ~600 KB of Hebrew, quotes and newlines
    const r = boundReport(7, { status: "draft-ready", tokens: 1, draft: { title: "t", path: "p", markdown, previewUrl: null } });
    const bytes = new TextEncoder().encode(JSON.stringify({ action: "finish", runId: 7, ...r })).length;
    expect(bytes).toBeLessThanOrEqual(MAX_REPORT_BYTES);
    expect(r.draft!.markdown.length).toBeGreaterThan(100_000);
    expect(markdown.startsWith(r.draft!.markdown)).toBe(true);
    expect(r.error).toMatch(/cut to fit/);
    const small = { status: "draft-ready" as const, tokens: 1, draft: { title: "t", path: "p", markdown: "קצר", previewUrl: null } };
    expect(boundReport(7, small)).toBe(small);
  });

  it("the report also respects the webhook's draft character limit, not only the byte cap", async () => {
    const { LIMITS } = await import("../../src/lib/pipeline-runs/stages");
    expect(MAX_DRAFT_CHARS).toBe(LIMITS.draft);
    const markdown = "a".repeat(350_000); // under the byte cap, over the 300,000-character limit
    const r = boundReport(7, { status: "draft-ready", tokens: 1, draft: { title: "t", path: "p", markdown, previewUrl: null } });
    expect(r.draft!.markdown.length).toBe(LIMITS.draft);
    expect(r.error).toMatch(/cut to fit/);
  });
});
