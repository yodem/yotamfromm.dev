#!/usr/bin/env node
// Regenerates content/how-i-work.json (the data behind /developer/how-i-work and the developer home's section) from
// Yotam's real setup: ~/.claude/skills/*/SKILL.md front matter and ~/.claude/plugins/installed_plugins.json, filtered
// through the allowlist content/how-i-work.config.yaml (default deny).
//
//   node scripts/how-i-work/sync.mjs [--skills <dir>] [--plugins <file>] [--config <file>] [--out <file>] [--check]
//
// Edit the allowlist (add an entry, change a "how I use it" line), re-run, commit the JSON. --check prints what
// would change and exits 1 if the committed file is stale (the date is ignored). This header is the documentation.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./generate.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const claude = path.join(os.homedir(), ".claude");
const configFile = opt("config", path.join(root, "content", "how-i-work.config.yaml"));
const outFile = opt("out", path.join(root, "content", "how-i-work.json"));

const data = generate({
  skillsDir: opt("skills", path.join(claude, "skills")),
  pluginsFile: opt("plugins", path.join(claude, "plugins", "installed_plugins.json")),
  config: fs.readFileSync(configFile, "utf8"),
});
const json = `${JSON.stringify(data, null, 2)}\n`;

if (args.includes("--check")) {
  const prev = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : null;
  const same = prev && JSON.stringify({ ...prev, generatedAt: "" }) === JSON.stringify({ ...data, generatedAt: "" });
  console.log(same ? "how-i-work: up to date" : "how-i-work: out of date, run node scripts/how-i-work/sync.mjs");
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(outFile, json);
const n = data.groups.reduce((s, g) => s + g.items.length, 0);
console.log(`how-i-work: ${n} entries in ${data.groups.length} groups -> ${path.relative(root, outFile)}`);
