// r6 G19 + G21: the guide character's assets. The style sheet (content/character.md) holds every prompt; the manifest
// matches the files on disk; every pose exists, is WebP and is at most 200 KB; and no AI image of Yotam is left in
// public/ (G19). Nothing here calls Codex.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as characterModule from "../../scripts/images/character.mjs";
import { CHARACTER } from "../../src/components/guide/character-manifest";

// the script is plain JS; its JSDoc types are too loose for these checks
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const character = characterModule as any;
const web = process.cwd();
const ERROR_POSE = /^(home|developer|philosopher|together)-(404|403|500)$|^admin-403$/;
const sheet = readFileSync(path.join(web, "..", "content", "character.md"), "utf8");

describe("content/character.md", () => {
  it("has the shared prompt and one prompt per pose", () => {
    const s = character.parseSheet(sheet);
    for (const k of ["shared", ...character.POSES]) expect(s[k].length).toBeGreaterThan(80);
  });
  it("forbids text, people and Yotam's likeness in the shared prompt every pose is sent with", () => {
    const s = character.parseSheet(sheet).shared;
    expect(s).toMatch(/NOT a human/);
    expect(s).toMatch(/not a likeness of any real person/);
    expect(s).toMatch(/no text of any kind/i);
  });
  it("a missing section is a usage error", () => {
    expect(() => character.parseSheet(sheet.replace("## Prompt: hint", "## Prompt: nope"))).toThrow(/hint/);
  });
  it("the pose prompt is shared + the pose's own block", () => {
    const s = character.parseSheet(sheet);
    expect(character.posePrompt(s, "together")).toBe(`${s.shared}\n\n${s.together}`);
    expect(character.posePrompt(s, "together")).toMatch(/epic handshake/);
  });
});

describe("character.mjs", () => {
  it("parses its arguments", () => {
    expect(character.parseArgs([])).toMatchObject({ command: "generate", poses: character.POSES, force: false, ref: true });
    expect(character.parseArgs(["--pose", "hint-together", "--force", "--no-ref"])).toMatchObject({ poses: ["hint-together"], force: true, ref: false });
    expect(character.parseArgs(["--sync"])).toEqual({ command: "sync" });
    expect(() => character.parseArgs(["--pose", "yotam"])).toThrow();
    expect(() => character.parseArgs(["--sync", "--force"])).toThrow();
  });
  it("attaches the base as the reference before -s, and the prompt last", () => {
    const a = character.codexArgs("P", "/tmp/w", "/tmp/w/reference.png");
    expect(a.slice(a.indexOf("--image"), a.indexOf("--image") + 3)).toEqual(["--image", "/tmp/w/reference.png", "-s"]);
    expect(a.at(-1)).toMatch(/attached image as the model reference[\s\S]*\n\nP$/);
    expect(character.codexArgs("P", "/tmp/w")).not.toContain("--image");
  });
  it("the manifest module round-trips its prompt hashes", () => {
    const state = Object.fromEntries(character.POSES.map((p: string) => [p, null]));
    state.base = { src: "/media/character/base.webp?v=abc", width: 1024, height: 1280, prompt: "123456789abc" };
    const text = character.manifestModule(state);
    expect(character.previousHashes(text)).toEqual({ base: "123456789abc" });
  });
});

describe("the poses on disk", () => {
  const dir = path.join(web, "public", "media", "character");
  it("every pose exists as WebP, at most 200 KB, and the manifest matches the file", async () => {
    const state = await character.stateFromDisk({ web, hashes: Object.fromEntries(Object.entries(CHARACTER).map(([k, v]) => [k, v?.prompt ?? ""])) });
    for (const p of character.POSES) {
      // the error-page poses (<mode>-404|403|500, admin-403) are made later on the dev server; until then the manifest says null
      if (ERROR_POSE.test(p) && !existsSync(path.join(dir, `${p}.webp`))) {
        expect(CHARACTER[p as keyof typeof CHARACTER]).toBeNull();
        continue;
      }
      const buf = readFileSync(path.join(dir, `${p}.webp`));
      expect(buf.subarray(0, 4).toString("latin1")).toBe("RIFF");
      expect(buf.subarray(8, 12).toString("latin1")).toBe("WEBP");
      expect(buf.length).toBeLessThanOrEqual(200 * 1024);
      expect(CHARACTER[p as keyof typeof CHARACTER]).toEqual(state[p]);
    }
  });
  it("each pose was made with the prompt the style sheet holds now", () => {
    const s = character.parseSheet(sheet);
    for (const p of character.POSES.filter((x: string) => CHARACTER[x as keyof typeof CHARACTER])) expect(CHARACTER[p as keyof typeof CHARACTER]?.prompt).toBe(character.promptHash(character.posePrompt(s, p)));
  });
  it("no AI image of Yotam is left in public/ (G19)", () => {
    const hero = path.join(web, "public", "media", "hero");
    const left = readdirSync(hero).filter((f) => /^me-/.test(f));
    expect(left).toEqual([]);
  });
});
