import { describe, expect, it } from "vitest";
import { clickEvent, type ElLike } from "@/lib/analytics/click-map";
import { nextScrollMilestones } from "@/lib/analytics/scroll-depth";

const PAGE = "https://yotamfromm.dev/developer/blog/x/";
type Spec = { tag?: string; attrs?: Record<string, string>; text?: string; ancestors?: string[]; sourceAttr?: string };
/** A tiny element double: `ancestors` lists the selectors this element sits inside (matched by substring). */
function el(s: Spec): ElLike {
  const self: ElLike = {
    tagName: (s.tag ?? "a").toUpperCase(),
    getAttribute: (n) => s.attrs?.[n] ?? null,
    textContent: s.text ?? "",
    closest(sel) {
      if (/a\[href\]|button|summary/.test(sel) && sel.includes("role=button")) return self;
      const hit = (s.ancestors ?? []).find((a) => sel.split(",").some((part) => part.trim() === a));
      if (hit) return { tagName: "DIV", getAttribute: (n) => (hit.startsWith("[data-ga-source]") && n === "data-ga-source" ? s.sourceAttr ?? null : s.attrs?.[n] ?? null), closest: () => null };
      return null;
    },
  };
  return self;
}

describe("clickEvent", () => {
  it("an internal link reports its path, never its text", () => {
    const r = clickEvent(el({ attrs: { href: "/developer/projects/anki/?x=1#y" }, text: "Yotam's private note", ancestors: ["main"] }), PAGE);
    expect(r).toEqual({ name: "ui_click", params: { click_type: "internal_link", click_target: "/developer/projects/anki/", click_section: "main" } });
  });
  it("an external link reports the host", () => {
    expect(clickEvent(el({ attrs: { href: "https://github.com/yodem/video-studio" }, ancestors: ["footer"] }), PAGE)?.params).toMatchObject({ click_type: "external_link", click_target: "github.com", click_section: "footer" });
  });
  it("mailto, tel and downloads are typed", () => {
    expect(clickEvent(el({ attrs: { href: "mailto:a@b.co" } }), PAGE)?.params).toMatchObject({ click_type: "mailto", click_target: "mailto" });
    expect(clickEvent(el({ attrs: { href: "/x/page.docx" } }), PAGE)?.params).toMatchObject({ click_type: "download", click_target: "/x/page.docx" });
    expect(clickEvent(el({ attrs: { href: "/x/y", download: "" } }), PAGE)?.params.click_type).toBe("download");
  });
  it("a button uses data-ga-label, then aria-label, then its short text, text cut to 40 characters", () => {
    expect(clickEvent(el({ tag: "button", attrs: { "data-ga-label": "theme" }, text: "x" }), PAGE)?.params.click_target).toBe("theme");
    expect(clickEvent(el({ tag: "button", attrs: { "aria-label": "Menu" }, text: "x" }), PAGE)?.params.click_target).toBe("Menu");
    expect(clickEvent(el({ tag: "button", text: "y".repeat(80) }), PAGE)?.params.click_target).toHaveLength(40);
    expect(clickEvent(el({ tag: "button" }), PAGE)?.params).toMatchObject({ click_type: "button", click_target: "button" });
  });
  it("sends nothing inside forms, comments, opted-out elements and admin pages", () => {
    expect(clickEvent(el({ tag: "button", ancestors: ["form"] }), PAGE)).toBeNull();
    expect(clickEvent(el({ tag: "button", ancestors: [".comments"] }), PAGE)).toBeNull();
    expect(clickEvent(el({ tag: "button", ancestors: ["[data-ga-no-click]"] }), PAGE)).toBeNull();
    expect(clickEvent(el({ tag: "button" }), "https://yotamfromm.dev/admin/analytics/")).toBeNull();
  });
  it("a click that is not on a link or button, and a null target, send nothing", () => {
    expect(clickEvent(null, PAGE)).toBeNull();
    expect(clickEvent({ tagName: "P", getAttribute: () => null, closest: () => null }, PAGE)).toBeNull();
  });
  it("agent surfaces report agent_action with their source; the menu and the tip have their own events", () => {
    expect(clickEvent(el({ attrs: { href: "/a.md", "data-ga-agent": "view_md" }, ancestors: ["[data-ga-source]"], sourceAttr: "avatar" }), PAGE)).toEqual({ name: "agent_action", params: { action: "view_md", source: "avatar" } });
    expect(clickEvent(el({ tag: "button", attrs: { "data-ga-menu": "", "aria-expanded": "false" }, ancestors: ["[data-ga-source]"], sourceAttr: "avatar" }), PAGE)).toEqual({ name: "agent_menu", params: { action: "open", source: "avatar" } });
    expect(clickEvent(el({ tag: "button", attrs: { "data-ga-menu": "", "aria-expanded": "true" } }), PAGE)?.params.action).toBe("close");
    expect(clickEvent(el({ tag: "button", attrs: { "data-ga-tip": "turn_off" } }), PAGE)).toEqual({ name: "agent_tip", params: { action: "turn_off" } });
  });
  it("never throws on a hostile element", () => {
    expect(clickEvent({ tagName: "A", getAttribute: () => { throw new Error("x"); }, closest: () => { throw new Error("y"); } }, PAGE)).toBeNull();
  });
});

describe("nextScrollMilestones", () => {
  it("sends nothing on a page that fits the screen", () => {
    expect(nextScrollMilestones([], 0, 800, 900)).toEqual([]);
    expect(nextScrollMilestones([], 0, 0, 5000)).toEqual([]);
  });
  it("sends each milestone once, ascending, as the viewport bottom advances", () => {
    expect(nextScrollMilestones([], 0, 1000, 4000)).toEqual([25]);
    expect(nextScrollMilestones([25], 1000, 1000, 4000)).toEqual([50]);
    expect(nextScrollMilestones([25, 50], 1000, 1000, 4000)).toEqual([]);
    expect(nextScrollMilestones([25, 50], 3000, 1000, 4000)).toEqual([75, 100]);
    expect(nextScrollMilestones([25, 50, 75, 100], 3000, 1000, 4000)).toEqual([]);
  });
  it("jumping to the end sends all of them", () => {
    expect(nextScrollMilestones([], 3000, 1000, 4000)).toEqual([25, 50, 75, 100]);
  });
  it("100 needs the real end of the page, not 99 percent", () => {
    expect(nextScrollMilestones([25, 50, 75], 2900, 1000, 4000)).toEqual([]);
  });
});

import { gaEvent } from "@/lib/analytics/ga-events";

describe("the new events go through the consent gate", () => {
  const ID = "G-AB12CD34EF";
  const doc = { querySelector: () => null, documentElement: { lang: "en" } };
  const env = (flag: boolean | undefined) => {
    const calls: unknown[][] = [];
    const win = { gtag: (...a: unknown[]) => calls.push(a), ...(flag === undefined ? {} : { [`ga-disable-${ID}`]: flag }) };
    return { calls, e: { win, storage: null, doc, pathname: "/developer/", id: ID } };
  };
  it("sends nothing before consent or after withdrawal, and sends with page context after consent", () => {
    for (const flag of [undefined, true]) {
      const { calls, e } = env(flag);
      expect(gaEvent("agent_action", { action: "copy_page", source: "avatar" }, e as never)).toBe(false);
      expect(gaEvent("scroll_depth", { percent: "25" }, e as never)).toBe(false);
      expect(calls).toEqual([]);
    }
    const { calls, e } = env(false);
    expect(gaEvent("agent_action", { action: "copy_page", source: "avatar" }, e as never)).toBe(true);
    expect(calls[0]).toEqual(["event", "agent_action", expect.objectContaining({ action: "copy_page", source: "avatar", content_mode: "developer", content_language: "en" })]);
  });
});
