// r12: How I work names the real setup, so public tool names pass the publish gate; private addresses, home paths and
// credentials still fail. Review round 3: the credential rule is strict again (any key followed by : or =), and a reader
// placeholder line passes only as an exact entry in scripts/safety-allow.txt, in the JS gate and the shell scan alike.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkSafety, compilePatterns, loadAllow, parseAllow } from "../../src/lib/cms/safety";

const patterns = compilePatterns(fs.readFileSync(path.join(process.cwd(), "scripts", "safety-patterns.txt"), "utf8"));
const allow = loadAllow();

describe("the publish safety patterns", () => {
  it("load, and the allowlist has entries", () => {
    expect(patterns?.length).toBeGreaterThan(10);
    expect(allow.size).toBeGreaterThan(0);
  });

  for (const ok of ["I run my agents in herdr panes.", "Long jobs run on my dev server.", "The dev-server reaches my Mac over Tailscale.", "cd ~/dev/<repo> && npm test",
    "one .claude/settings.local.json in each project"]) {
    it(`allows: ${ok}`, () => expect(checkSafety(ok, patterns, new Set())).toEqual({ ok: true }));
  }

  for (const bad of ["ssh yotam-server", "curl http://10.0.0.5/", "open https://box.tail1234.ts.net", "cat /Users/a/notes", "ls /home/a", "open localhost:3000", "export X=ghp_abcdefghijklmnopqrstuvwxyz0123",
    '"api_key": "abc123secretvalue"', "API_KEY=abc123", "token: hunter2", "ping box.local", "ssh pi.local:22", "dig box.local.", "ssh box.local.:22",
    '"api_key": "  abc123secretvalue"', '"api_key":\n  "abc123secretvalue"', "token:\n  hunter2", '"password": "$uperSecret123"', '"api_key": "<not closed',
    // review round 3: placeholder-looking values are no longer exempt by pattern
    '{"password":"{MyRealPassword123}"}', "password=${PREFIX}hunter2", 'password="\nhunter2"', "?api_key=<your-api-key>", '"x-api-key": "${user_config.exa_api_key}"',
    // review round 4: a key and its value split across lines
    '{"password"\n: "hunter2"}', "token\n=\nhunter2"]) {
    it(`blocks: ${JSON.stringify(bad)}`, () => expect(checkSafety(bad, patterns, new Set()).ok).toBe(false));
  }
});

describe("the exact-line allowlist", () => {
  it("lets every listed line through, and only that exact line", () => {
    for (const line of allow) {
      expect(checkSafety(line, patterns, allow), line).toEqual({ ok: true });
      expect(checkSafety(`  ${line}  `, patterns, allow), "surrounding spaces are trimmed").toEqual({ ok: true });
      expect(checkSafety(line + "x", patterns, allow).ok, `${line} + one character`).toBe(false);
    }
  });
  it("an allowlisted line cannot carry a value onto the next line (review round 4)", () => {
    expect(allow.has("?api_key=")).toBe(false);
    expect(checkSafety("const u = `https://example.com/\n?api_key=\nhunter2`.replace(/\\s/g, \"\");", patterns, allow).ok).toBe(false);
  });
  it("a listed line passes only on its own line", () => {
    const listed = [...allow].find((l) => l.includes("<your-nli-api-key>"))!;
    expect(checkSafety(`config:\n${listed}\nmore`, patterns, allow)).toEqual({ ok: true });
    expect(checkSafety(`${listed} "token": "abc"`, patterns, allow).ok).toBe(false);
  });
  it("parseAllow ignores comments and blank lines", () => {
    expect([...parseAllow("# c\n\n  x=1  \n")]).toEqual(["x=1"]);
  });
});

// the shell gate (safety-check.sh, used by safety-scan.sh) reads the same two files and must agree
describe("the shell scan agrees", () => {
  const run = (text: string) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "safety-"));
    fs.writeFileSync(path.join(dir, "page.txt"), text);
    try {
      execFileSync("sh", [path.join(process.cwd(), "scripts", "safety-check.sh"), dir], { stdio: "pipe" });
      return 0;
    } catch (e) {
      return (e as { status: number }).status;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  it("blocks a real credential and the round-3 shapes", () => {
    for (const bad of ['"api_key": "abc123secretvalue"', '{"password":"{MyRealPassword123}"}', "password=${PREFIX}hunter2", "token:"]) expect(run(bad + "\n"), bad).toBe(1);
  });
  it("blocks a line that starts with : or = and a value (the second half of a split key)", () => {
    expect(run('"password"\n: "hunter2"\n')).toBe(1);
  });
  it("is invalid, never clean, when the allowlist path is not a readable file", () => {
    const allowPath = path.join(process.cwd(), "scripts", "safety-allow.txt");
    const saved = fs.readFileSync(allowPath);
    fs.rmSync(allowPath);
    fs.mkdirSync(allowPath);
    try { expect(run('"api_key": "abc123secretvalue"\n')).toBe(2); } finally { fs.rmSync(allowPath, { recursive: true }); fs.writeFileSync(allowPath, saved); }
  });
  it("lets the allowlisted lines through, and blocks one changed character", () => {
    const listed = [...allow];
    expect(run(listed.join("\n") + "\nplain text\n")).toBe(0);
    expect(run(listed[0] + "x\n")).toBe(1);
  });
});
