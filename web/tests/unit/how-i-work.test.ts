// r8 D6 (R-SS-24, R-TE-17): the "how I work" generator reads skills and plugins through an ALLOWLIST (default deny) and
// the page renders only what the generated JSON holds. Fixture folders stand in for ~/.claude.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import * as gen from "../../scripts/how-i-work/generate.mjs";
import { loadHowIWork, parseHowIWork } from "@/components/developer/howIWork";

/* eslint-disable @typescript-eslint/no-explicit-any */
const { findPrivate, firstSentence, parseConfig } = gen as any;
const generate = gen.generate as (o: any) => any;

const dirs: string[] = [];
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "hiw-"));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function skill(root: string, name: string, description: string) {
  fs.mkdirSync(path.join(root, name), { recursive: true });
  fs.writeFileSync(path.join(root, name, "SKILL.md"), `---\nname: ${name}\ndescription: ${JSON.stringify(description)}\n---\n\nbody\n`);
}

const CONFIG = `
groups:
  - { id: g1, title: "קבוצה" }
entries:
  - { id: alpha, title: "alpha", how: "שורה", group: g1 }
  - { id: tav, source: "tav-*", title: "tav", how: "משפחה", group: g1 }
principles:
  - { id: p1, title: "עיקרון", text: "טקסט" }
`;

function fixture() {
  const skills = tmp();
  skill(skills, "alpha", "Alpha does a thing. And a second sentence.");
  skill(skills, "tav-search", "Search.");
  skill(skills, "tav-crawl", "Crawl.");
  skill(skills, "secret-skill", "Not in the allowlist.");
  skill(skills, "close", "Not in the allowlist either.");
  const plugins = path.join(tmp(), "installed_plugins.json");
  fs.writeFileSync(plugins, JSON.stringify({ version: 2, plugins: {} }));
  return { skills, plugins };
}

const withEntry = (entry: string) => CONFIG.replace("principles:", `  - ${entry}\nprinciples:`);
const NOW = new Date("2026-10-25T10:00:00Z");

describe("the generator", () => {
  it("keeps only allowlisted entries (default deny) and takes the description from the SKILL.md front matter", () => {
    const f = fixture();
    const out = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW });
    const ids = out.groups.flatMap((g: { items: { id: string }[] }) => g.items.map((i) => i.id));
    expect(ids).toEqual(["alpha", "tav"]);
    expect(JSON.stringify(out)).not.toContain("secret-skill");
    expect(JSON.stringify(out)).not.toContain("close");
    expect(out.generatedAt).toBe("2026-10-25");
    const alpha = out.groups[0].items[0];
    expect(alpha.description).toBe("Alpha does a thing.");
    expect(out.groups[0].items[1]).toMatchObject({ id: "tav", count: 2, source: "tav-*" });
    expect(out.principles).toEqual([{ id: "p1", title: "עיקרון", text: "טקסט" }]);
  });

  it("an allowlist entry that is not installed is dropped; adding an entry adds exactly that item, with no other change", () => {
    const f = fixture();
    const before = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW });
    const withMissing = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: withEntry(`{ id: ghost, title: "ghost", how: "x", group: g1 }`), now: NOW });
    expect(withMissing).toEqual(before);
    skill(f.skills, "beta", "Beta works.");
    const added = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: withEntry(`{ id: beta, title: "beta", how: "חדש", group: g1 }`), now: NOW });
    expect(added.groups[0].items.map((i: { id: string }) => i.id)).toEqual(["alpha", "tav", "beta"]);
    expect(added.groups[0].items.slice(0, 2)).toEqual(before.groups[0].items);
  });

  it("changing one skill description changes exactly that item", () => {
    const f = fixture();
    const a = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW });
    skill(f.skills, "alpha", "Alpha now does something else.");
    const b = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW });
    expect(b.groups[0].items[0].description).toBe("Alpha now does something else.");
    expect(b.groups[0].items[1]).toEqual(a.groups[0].items[1]);
  });

  it("plugins come from installed_plugins.json, by name without the marketplace", () => {
    const f = fixture();
    fs.writeFileSync(f.plugins, JSON.stringify({ version: 2, plugins: { "superpowers@claude-plugins-official": [{ scope: "user", installPath: "/nonexistent/x", version: "1" }] } }));
    const cfg = `groups:\n  - { id: g1, title: "ק" }\nentries:\n  - { id: superpowers, kind: plugin, title: "superpowers", how: "ערכה", group: g1 }\n  - { id: alpha, kind: plugin, title: "alpha", how: "x", group: g1 }\n`;
    const out = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: cfg, now: NOW });
    expect(out.groups[0].items.map((i: { id: string }) => i.id)).toEqual(["superpowers"]); // alpha is a skill, not a plugin
  });

  it("the output contains no host path, IP or email: a leaking source makes the generator refuse", () => {
    const f = fixture();
    const out = generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW });
    expect(findPrivate(JSON.stringify(out))).toEqual([]);
    skill(f.skills, "alpha", "See /home/someone/secret/notes.md for details.");
    expect(() => generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW })).toThrow(/host path/);
    skill(f.skills, "alpha", "Mail me at someone@example.com.");
    expect(() => generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW })).toThrow(/email/);
    skill(f.skills, "alpha", "Runs on 10.0.0.12 inside.");
    expect(() => generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW })).toThrow(/IP/);
  });

  it("catches a host path inside Markdown backticks or punctuation (regression)", () => {
    const f = fixture();
    for (const d of ["Read `/home/yotam/private/setup.md` before proceeding.", "Open (/Users/yo/x), then go.", "Config: `~/notes.md`.", "See [x](/root/a)."]) {
      skill(f.skills, "alpha", d);
      expect(() => generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW }), d).toThrow(/host path|home-relative/);
    }
    skill(f.skills, "alpha", "Docs at https://example.com/home/page are fine.");
    expect(() => generate({ skillsDir: f.skills, pluginsFile: f.plugins, config: CONFIG, now: NOW })).not.toThrow();
  });

  it("rejects a malformed allowlist", () => {
    expect(() => parseConfig(`groups: [{ id: g, title: t }]\nentries: [{ id: a, title: a, how: h, group: nope }]`)).toThrow(/unknown group/);
    expect(() => parseConfig(`groups: [{ id: g, title: t }]\nentries: [{ id: a, title: a, how: h, group: g }, { id: a, title: a, how: h, group: g }]`)).toThrow(/duplicate/);
    expect(() => parseConfig(`groups: [{ id: g, title: t }]\nentries: [{ id: a, title: a, how: h, group: g, link: "http://x.y" }]`)).toThrow(/https/);
  });

  it("firstSentence takes one sentence and caps its length", () => {
    expect(firstSentence("One. Two.")).toBe("One.");
    expect(firstSentence("x".repeat(400)).length).toBeLessThanOrEqual(180);
  });
});

describe("the page data", () => {
  it("parseHowIWork drops malformed entries instead of rendering them", () => {
    const d = parseHowIWork({ generatedAt: "2026-10-25", groups: [{ id: "g", title: "ק", items: [{ id: "a", title: "a", how: "h" }, { id: 1 }, { id: "b", title: "b", how: "h", link: "http://insecure" }] }, { id: 2 }], principles: [{ id: "p" }] });
    expect(d.groups).toHaveLength(1);
    expect(d.groups[0].items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(d.groups[0].items[1].link).toBeUndefined();
    expect(d.principles).toEqual([]);
  });

  it("a missing file gives an empty section, not a crash", () => {
    expect(loadHowIWork(tmp())).toEqual({ generatedAt: "", principles: [], groups: [] });
  });

  it("the committed content/how-i-work.json is valid, has entries and principles, and leaks nothing", () => {
    const raw = fs.readFileSync(path.join(process.cwd(), "content", "how-i-work.json"), "utf8");
    expect(findPrivate(raw)).toEqual([]);
    const d = loadHowIWork();
    expect(d.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d.principles.length).toBeGreaterThanOrEqual(3);
    const ids = d.groups.flatMap((g) => g.items.map((i) => i.id));
    expect(ids.length).toBeGreaterThanOrEqual(10);
    // every shipped item is on the allowlist, and the excluded ones are not in the output
    const allow = parseConfig(fs.readFileSync(path.join(process.cwd(), "content", "how-i-work.config.yaml"), "utf8"));
    for (const id of ids) expect(allow.entries.map((e: { id: string }) => e.id), id).toContain(id);
    for (const banned of ["i-owe", "close", "cognetivy", "team-lead", "kohelet-course", "course-anki-deck", "annas-archive-ebooks", "herdr"]) {
      expect(raw, banned).not.toContain(`"${banned}"`);
    }
  });
});
