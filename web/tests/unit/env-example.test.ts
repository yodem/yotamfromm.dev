import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every env var the code reads must be named in web/.env.example, and that file must never hold a value.
const ROOT = path.resolve(__dirname, "../..");
const SCAN = ["src", "scripts", "next.config.ts"];
const EXT = /\.(ts|tsx|js|mjs|cjs)$/;
// process.env.X, process.env["X"], env.X / deps.env.X (injected env objects), has("X") in config.ts.
const PATTERNS = [
  /process\.env\.([A-Z][A-Z0-9_]+)/g,
  /process\.env\[\s*["'`]([A-Z][A-Z0-9_]+)["'`]\s*\]/g,
  /\benv\.([A-Z][A-Z0-9_]+)/g,
  /\bhas\(\s*["']([A-Z][A-Z0-9_]+)["']\s*\)/g,
];
const DESTRUCTURE = /(?:const|let|var)\s*\{([^}]*)\}\s*=\s*(?:process\.)?env\b/g;

function files(p: string): string[] {
  const abs = path.join(ROOT, p);
  if (statSync(abs).isFile()) return EXT.test(abs) ? [abs] : [];
  return readdirSync(abs).flatMap((name) =>
    name === "node_modules" || name.startsWith(".") ? [] : files(path.join(p, name)),
  );
}

function usedNames(): Set<string> {
  const names = new Set<string>();
  for (const f of SCAN.flatMap(files)) {
    const src = readFileSync(f, "utf8");
    for (const re of PATTERNS) for (const m of src.matchAll(re)) names.add(m[1]);
    for (const m of src.matchAll(DESTRUCTURE))
      for (const part of m[1].split(",")) {
        const name = part.split(/[:=]/)[0].trim();
        if (/^[A-Z][A-Z0-9_]+$/.test(name)) names.add(name);
      }
  }
  return names;
}

const example = readFileSync(path.join(ROOT, ".env.example"), "utf8");
const entries = example.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
const listed = new Set(entries.map((l) => l.split("=")[0].trim()));

describe(".env.example", () => {
  it("lists every env var read in src/, scripts/ and next.config.ts", () => {
    const missing = [...usedNames()].filter((n) => !listed.has(n)).sort();
    expect(missing, `add these to web/.env.example: ${missing.join(", ")}`).toEqual([]);
  });

  it("holds names only: every entry is NAME= with nothing after the =", () => {
    const bad = entries.filter((l) => !/^[A-Z][A-Z0-9_]*=$/.test(l.trim()));
    expect(bad).toEqual([]);
  });

  it("gives every entry a one-line purpose comment just above it (or above its group)", () => {
    const lines = example.split("\n");
    const undocumented = lines
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => /^[A-Z]/.test(l))
      .filter(({ i }) => {
        for (let j = i - 1; j >= 0; j--) {
          if (lines[j].startsWith("#")) return false;
          if (!/^[A-Z][A-Z0-9_]*=$/.test(lines[j])) return true;
        }
        return true;
      })
      .map(({ l }) => l);
    expect(undocumented).toEqual([]);
  });

  it("names no variable twice", () => {
    expect(entries.length).toBe(listed.size);
  });
});
