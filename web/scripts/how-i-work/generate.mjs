// The "how I work" generator (r8 D6; R-SS-24, R-TE-17). Pure: reads a skills folder (<name>/SKILL.md front matter),
// the plugins registry (installed_plugins.json) and an ALLOWLIST config, and returns the data the page renders.
// Default deny: only an entry named in the config can appear; an entry whose source is not installed is dropped, so the
// page always reflects the real setup. Output is checked for anything private (host paths, IPs, emails) and the
// generator throws instead of writing it. No component holds a list: edit the config, re-run sync.mjs, the page changes.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import yaml from "js-yaml";

const KINDS = ["skill", "plugin"];
/** Patterns that must never reach the output. */
export const PRIVATE_PATTERNS = [
  [/(?<![\w.:-])\/(?:home|Users|root|tmp|var|etc|mnt|opt)\/\S*/, "a host path"],
  [/(?<![\w.])~\/\.?[\w.-]+/, "a home-relative path"],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/, "an IP address"],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/, "an email address"],
  [/\b[A-Za-z]:\\/, "a Windows path"],
];

/** Every string value in a JSON-like tree (keys excluded). */
export function* stringsOf(v) {
  if (typeof v === "string") yield v;
  else if (Array.isArray(v)) for (const x of v) yield* stringsOf(x);
  else if (v && typeof v === "object") for (const x of Object.values(v)) yield* stringsOf(x);
}

export function findPrivate(text) {
  return PRIVATE_PATTERNS.flatMap(([re, what]) => (re.test(text) ? [what] : []));
}

const str = (v, what) => {
  if (typeof v !== "string" || !v.trim()) throw new Error(`how-i-work config: ${what} must be a non-empty string`);
  return v.trim();
};

/** Validate and normalise the allowlist config. Throws a readable error on a malformed entry. */
export function parseConfig(raw) {
  const cfg = typeof raw === "string" ? yaml.safeLoad(raw) : raw;
  if (!cfg || typeof cfg !== "object") throw new Error("how-i-work config: empty");
  const groups = (cfg.groups ?? []).map((g, i) => ({ id: str(g.id, `groups[${i}].id`), title: str(g.title, `groups[${i}].title`) }));
  const groupIds = new Set(groups.map((g) => g.id));
  const seen = new Set();
  const entries = (cfg.entries ?? []).map((e, i) => {
    const id = str(e.id, `entries[${i}].id`);
    if (seen.has(id)) throw new Error(`how-i-work config: duplicate entry id "${id}"`);
    seen.add(id);
    const kind = e.kind ?? "skill";
    if (!KINDS.includes(kind)) throw new Error(`how-i-work config: ${id}: kind must be skill or plugin`);
    const group = str(e.group, `${id}.group`);
    if (!groupIds.has(group)) throw new Error(`how-i-work config: ${id}: unknown group "${group}"`);
    if (e.link != null && !/^https:\/\//.test(String(e.link))) throw new Error(`how-i-work config: ${id}: link must be https`);
    return { id, kind, source: e.source ? str(e.source, `${id}.source`) : id, title: str(e.title, `${id}.title`), how: str(e.how, `${id}.how`), group, link: e.link ? String(e.link) : undefined };
  });
  const principles = (cfg.principles ?? []).map((p, i) => ({ id: str(p.id, `principles[${i}].id`), title: str(p.title, `principles[${i}].title`), text: str(p.text, `principles[${i}].text`) }));
  return { groups, entries, principles };
}

const globToRe = (g) => new RegExp(`^${g.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);

/** First sentence of a description, capped, with whitespace collapsed. */
export function firstSentence(text, max = 180) {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  const m = flat.match(/^(.+?[.!?])(?:\s|$)/);
  const s = m ? m[1] : flat;
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

function readSkills(skillsDir) {
  const out = new Map();
  if (!skillsDir || !fs.existsSync(skillsDir)) return out;
  for (const name of fs.readdirSync(skillsDir).sort()) {
    const file = path.join(skillsDir, name, "SKILL.md");
    if (!fs.existsSync(file)) continue;
    try {
      const { data } = matter(fs.readFileSync(file, "utf8"));
      out.set(String(data.name ?? name), { description: firstSentence(data.description) });
    } catch {
      /* an unreadable skill is skipped, like one that is not installed */
    }
  }
  return out;
}

function readPlugins(pluginsFile) {
  const out = new Map();
  if (!pluginsFile || !fs.existsSync(pluginsFile)) return out;
  const reg = JSON.parse(fs.readFileSync(pluginsFile, "utf8"));
  for (const [key, installs] of Object.entries(reg.plugins ?? {})) {
    const name = key.split("@")[0];
    const first = Array.isArray(installs) ? installs[0] : undefined;
    let description = "";
    if (first?.installPath) {
      try {
        description = firstSentence(JSON.parse(fs.readFileSync(path.join(first.installPath, ".claude-plugin", "plugin.json"), "utf8")).description);
      } catch {
        /* no manifest: the entry shows its own "how" line only */
      }
    }
    out.set(name, { description });
  }
  return out;
}

/**
 * @param {{ skillsDir?: string, pluginsFile?: string, config: string|object, now?: Date }} o
 * @returns {{ generatedAt: string, principles: object[], groups: object[] }}
 */
export function generate({ skillsDir, pluginsFile, config, now = new Date() }) {
  const cfg = parseConfig(config);
  const skills = readSkills(skillsDir);
  const plugins = readPlugins(pluginsFile);
  const items = new Map(cfg.groups.map((g) => [g.id, []]));
  for (const e of cfg.entries) {
    const pool = e.kind === "plugin" ? plugins : skills;
    const re = globToRe(e.source);
    const hit = [...pool.entries()].filter(([name]) => re.test(name));
    if (!hit.length) continue;
    items.get(e.group).push({
      id: e.id,
      kind: e.kind,
      title: e.title,
      how: e.how,
      source: hit.length > 1 ? e.source : hit[0][0],
      count: hit.length,
      description: hit.length === 1 ? hit[0][1].description : "",
      ...(e.link ? { link: e.link } : {}),
    });
  }
  const out = {
    generatedAt: now.toISOString().slice(0, 10),
    principles: cfg.principles,
    groups: cfg.groups.map((g) => ({ ...g, items: items.get(g.id) })).filter((g) => g.items.length),
  };
  // Each output string is checked on its own, before serialization: JSON escaping and Markdown punctuation around a
  // value (backticks, quotes, brackets) must not hide a host path.
  const leaks = [...stringsOf(out)].flatMap((x) => findPrivate(x));
  if (leaks.length) throw new Error(`how-i-work: output contains ${[...new Set(leaks)].join(", ")}; fix the config or the source`);
  return out;
}
