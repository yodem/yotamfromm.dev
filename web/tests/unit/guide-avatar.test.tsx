// r8 B10 (after G3): the guide avatar is the "לסוכנים" menu on every page: the mode's hint portrait, a named toggle
// that controls a hidden region with the agent actions, Word only under the philosopher prefix.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let current = "/";
vi.mock("next/navigation", () => ({ usePathname: () => current }));

import GuideAvatarServer from "../../src/components/guide/GuideAvatarServer";
import { CHARACTER } from "../../src/components/guide/character-manifest";
import { hintPose, guideModeOfPath } from "../../src/components/guide/characters";
import { agentActionsLabels } from "../../src/lib/agents/copy";

const html = (p: string) => ((current = p), renderToStaticMarkup(<GuideAvatarServer />));

describe("GuideAvatar", () => {
  it("shows the mapped hint portrait of the page's mode", () => {
    for (const p of ["/developer/projects/x/", "/philosopher/blog/", "/together/posts/", "/about/", "/"]) {
      const pose = hintPose(guideModeOfPath(p));
      const m = html(p);
      expect(m).toContain(`data-guide-pose="${pose}"`);
      expect(m).toContain(`src="${CHARACTER[pose]!.src}"`);
    }
  });
  it("is a keyboard disclosure: a named button controlling a hidden labelled region", () => {
    const m = html("/about/");
    expect(m).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+"[^>]*aria-label="[^"]+"/);
    expect(m).toMatch(/role="region"[^>]*hidden=""/);
    expect(m).toContain('href="/about.md"');
    expect(m).toContain(agentActionsLabels().copyPage);
    expect(m).toContain(agentActionsLabels().copyLlmsLink);
  });
  it("offers Word only on philosopher pages", () => {
    expect(html("/developer/")).not.toContain("/api/export/docx/");
    expect(html("/philosopher/articles/x/")).toContain("/api/export/docx/?path=%2Fphilosopher%2Farticles%2Fx%2F");
  });
  it("puts the toggle before the panel, so Tab moves from the toggle into the open actions (review r2)", () => {
    const m = html("/about/");
    expect(m.indexOf("guide-avatar-toggle")).toBeGreaterThan(-1);
    expect(m.indexOf("guide-avatar-toggle")).toBeLessThan(m.indexOf('role="region"'));
  });
});

import { TIP_ID, TIP_SESSION_KEY, tipDue } from "../../src/components/guide/GuideAvatar";
import { closeHint, hintKey } from "../../src/components/guide/guideState";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("agents menu analytics markup (2026-10-29)", () => {
  it("marks the toggle as the menu and the avatar as the source, and every row as an agent action", () => {
    const m = html("/philosopher/articles/x/");
    expect(m).toContain('data-ga-source="avatar"');
    expect(m).toMatch(/<button[^>]*data-ga-menu=""/);
    for (const a of ["copy_page", "view_md", "open_llms", "copy_llms_link", "open_claude", "open_chatgpt", "download_docx", "close_menu"]) {
      expect(m, a).toContain(`data-ga-agent="${a}"`);
    }
  });
  it("renders no reminder on the server: it appears only after hydration and a delay", () => {
    expect(html("/")).not.toContain("guide-avatar-tip");
  });
});

describe("the reminder bubble rule", () => {
  it("is due on a first visit, once per session, and never after 'Do not remind me'", () => {
    const local = mem();
    const session = mem();
    expect(tipDue(local, session)).toBe(true);
    session.setItem(TIP_SESSION_KEY, "1"); // 'Got it' or opening the menu: not again this session
    expect(tipDue(local, session)).toBe(false);
    expect(tipDue(local, mem())).toBe(true); // a new session shows it again
    closeHint(TIP_ID, local); // 'Do not remind me'
    expect(local.getItem(hintKey(TIP_ID))).toBe("1");
    expect(tipDue(local, mem())).toBe(false);
  });
  it("with blocked storage the bubble may show and nothing throws", () => {
    expect(tipDue(null, null)).toBe(true);
    const throwing = { getItem: () => { throw new Error("blocked"); }, setItem: () => {} };
    expect(tipDue(throwing, throwing)).toBe(true);
  });
});
