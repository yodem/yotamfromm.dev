import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.join(process.cwd(), "src");
const he = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8"));
const has = (ns: string, key: string) =>
  `${ns}.${key}`.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), he) !== undefined;

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? walk(f) : /\.(ts|tsx)$/.test(e.name) ? [f] : [];
  });
}

describe("message keys used in source", () => {
  it("every literal t('key') exists in he.json (the one locale)", () => {
    const missing: string[] = [];
    let checked = 0;
    for (const file of walk(root)) {
      const src = fs.readFileSync(file, "utf8");
      const vars = new Map<string, string>();
      for (const m of src.matchAll(/const (\w+) = await getTranslations\(\{ locale(?:: \w+)?, namespace: "(\w+)" \}\)/g)) vars.set(m[1], m[2]);
      for (const [v, ns] of vars) {
        for (const m of src.matchAll(new RegExp(`\\b${v}\\(\\s*"([\\w.]+)"`, "g"))) {
          checked++;
          if (!has(ns, m[1])) missing.push(`${path.relative(root, file)}: ${ns}.${m[1]}`);
        }
      }
    }
    expect(checked).toBeGreaterThan(30);
    expect(missing).toEqual([]);
  });
});
