// Fails (exit 1) when a message key exists in one locale file but not another, or when he.json is missing.
// A second locale file (e.g. en.json) must match he.json key for key, unless it is a partial: a top-level "_scope"
// array lists the key prefixes it covers (r12: en.json holds the developer section's copy only). A partial must have
// every he.json key inside its scope (a missing English message fails here, not in front of a reader) and no key that
// he.json does not have; he.json keys outside the scope are Hebrew-only.
// Usage: node scripts/check-messages.mjs [messagesDir]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const dir = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), "..", "messages");
if (!existsSync(join(dir, "he.json"))) {
  console.error("missing he.json");
  process.exit(1);
}
const flat = (o, p = "") =>
  Object.entries(o)
    .filter(([k]) => !(p === "" && k.startsWith("_")))
    .flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const parsed = new Map(files.map((f) => [f, JSON.parse(readFileSync(join(dir, f), "utf8"))]));
const keys = new Map(files.map((f) => [f, new Set(flat(parsed.get(f)))]));
const inScope = (k, scope) => scope.some((s) => k === s || k.startsWith(`${s}.`));
const partials = new Map(files.filter((f) => Array.isArray(parsed.get(f)._scope)).map((f) => [f, parsed.get(f)._scope]));
const full = files.filter((f) => !partials.has(f));
const all = new Set(full.flatMap((f) => [...keys.get(f)]));

let missing = 0;
for (const f of full) {
  for (const k of all) {
    if (!keys.get(f).has(k)) {
      console.error(`missing in ${f}: ${k}`);
      missing += 1;
    }
  }
}
for (const [f, scope] of partials) {
  for (const k of all) {
    if (inScope(k, scope) && !keys.get(f).has(k)) {
      console.error(`missing in ${f}: ${k}`);
      missing += 1;
    }
  }
  for (const k of keys.get(f)) {
    if (!all.has(k)) {
      console.error(`unknown in ${f} (not in the full catalogue): ${k}`);
      missing += 1;
    }
  }
}
// content/labels.json is the only source of category and series names (he and en); every entry names both.
const labelsFile = join(dir, "..", "content", "labels.json");
if (existsSync(labelsFile)) {
  const labels = JSON.parse(readFileSync(labelsFile, "utf8"));
  for (const kind of ["categories", "series"]) {
    for (const [slug, e] of Object.entries(labels[kind] ?? {})) {
      for (const loc of ["he", "en"]) {
        if (typeof e[loc] !== "string" || !e[loc].trim()) {
          console.error(`labels.json ${kind}.${slug}: missing ${loc} name`);
          missing += 1;
        }
      }
    }
  }
}
if (missing) process.exit(1);
console.log(`messages ok: ${all.size} keys in ${files.join(", ")}`);
