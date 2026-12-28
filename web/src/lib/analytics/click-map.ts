// Which GA4 event, if any, one click is worth (pure: the listener passes the clicked element, this decides).
//   - data-ga-agent="<action>"  -> agent_action { action, source }   (the agent surfaces: avatar menu, contents block, export panel)
//   - data-ga-menu              -> agent_menu   { action: open|close, source } (read from aria-expanded before the click is applied)
//   - data-ga-tip="<action>"    -> agent_tip    { action }
//   - any other link or button  -> ui_click     { click_type, click_target, click_section }
// What is never sent: clicks inside forms, the comments, an opted-out element ([data-ga-no-click]) or an admin page.
// click_target is a data-ga-label, else the link's path (internal) or host (external), else a button's aria-label or its
// own short text; never the text of a link, an input value or anything from a comment. Values are cut to 100 characters
// by gaEvent. Nothing here throws.
export interface ElLike {
  tagName: string;
  getAttribute(name: string): string | null;
  closest(selector: string): ElLike | null;
  textContent?: string | null;
}

export interface ClickEvent {
  name: "agent_action" | "agent_menu" | "agent_tip" | "ui_click";
  params: Record<string, string>;
}

const TARGET_MAX = 40;
const DOWNLOAD_EXT = /\.(pdf|docx?|md|txt|zip|epub|xlsx?|csv|mp3|mp4)$/i;
const SECTIONS: ReadonlyArray<[string, string]> = [
  ["header, [role=banner]", "header"],
  ["nav, [role=navigation]", "nav"],
  ["aside, [role=complementary]", "aside"],
  ["footer, [role=contentinfo]", "footer"],
  ["main, [role=main]", "main"],
];
const clean = (s: string | null | undefined, max = TARGET_MAX): string => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function sectionOf(el: ElLike): string {
  const set = el.closest("[data-ga-section]")?.getAttribute("data-ga-section");
  if (set) return clean(set);
  for (const [sel, name] of SECTIONS) if (el.closest(sel)) return name;
  return "other";
}

function linkInfo(el: ElLike, pageHref: string): { type: string; target: string } {
  const raw = el.getAttribute("href") ?? "";
  if (/^mailto:|^tel:/i.test(raw)) return { type: "mailto", target: raw.startsWith("tel:") ? "tel" : "mailto" };
  try {
    const u = new URL(raw, pageHref);
    const here = new URL(pageHref);
    if (el.getAttribute("download") !== null || DOWNLOAD_EXT.test(u.pathname)) return { type: "download", target: u.origin === here.origin ? u.pathname : u.hostname };
    if (u.origin !== here.origin) return { type: "external_link", target: u.hostname };
    return { type: "internal_link", target: u.pathname };
  } catch {
    return { type: "internal_link", target: "invalid" };
  }
}

/** The event this click is worth, or null when it is not a click on a link or button, or it is excluded. */
export function clickEvent(target: ElLike | null | undefined, pageHref: string): ClickEvent | null {
  try {
    const el = target?.closest("a[href], button, [role=button], summary") ?? null;
    if (!el) return null;
    if (el.closest("[data-ga-no-click], form, .comments, .comment, #comments")) return null;
    if (new URL(pageHref).pathname.startsWith("/admin")) return null;
    const source = el.closest("[data-ga-source]")?.getAttribute("data-ga-source") ?? "";
    const agent = el.getAttribute("data-ga-agent");
    if (agent) return { name: "agent_action", params: { action: clean(agent), ...(source ? { source } : {}) } };
    if (el.getAttribute("data-ga-menu") !== null) {
      const open = el.getAttribute("aria-expanded") === "true";
      return { name: "agent_menu", params: { action: open ? "close" : "open", ...(source ? { source } : {}) } };
    }
    const tip = el.getAttribute("data-ga-tip");
    if (tip) return { name: "agent_tip", params: { action: clean(tip) } };
    const label = clean(el.getAttribute("data-ga-label"));
    const isLink = el.tagName.toLowerCase() === "a";
    const info = isLink ? linkInfo(el, pageHref) : null;
    const fallback = clean(el.getAttribute("aria-label")) || clean(el.textContent) || "button";
    return {
      name: "ui_click",
      params: { click_type: info?.type ?? "button", click_target: label || info?.target || fallback, click_section: sectionOf(el) },
    };
  } catch {
    return null;
  }
}
