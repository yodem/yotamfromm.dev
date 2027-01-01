"use client";

// The guide avatar as the "לסוכנים" menu (r8 B10, after G3): a small round portrait of the page's mode character fixed
// in a corner; activating it opens the agent actions (the rows of AgentRows, the same as the contents-column block). Which portrait is decided only by characters.ts (path -> mode -> hint pose).
// - The portrait is the toggle button: native <button>, aria-expanded/aria-controls, Tab walks the actions, Escape
//   closes and returns focus, a click outside closes, results go to a polite live region.
// - Twins come from pageTwins(pathname); no mode or route is named here. Labels come from the server half.
// - Server-rendered like AgentActions; without JS the toggle does nothing and the twins stay linked in <head>.
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { AgentActionsLabels } from "@/lib/agents/export-copy";
import { CHARACTER } from "./character-manifest";
import { guideModeOfPath, hintPose } from "./characters";
import { gaEvent } from "@/lib/analytics/ga-events";
import { isSearchPath } from "@/lib/search/paths";
import { closeHint, isHintClosed } from "./guideState";
import AgentRows from "../export/AgentRows";
import "../export/agent-block.css";
import "../export/export.css";
import "./guide.css";

/** The reminder bubble: shown once per browser session until the visitor presses "Do not remind me" (then never). */
export const TIP_ID = "agents-tip";
const TIP_DELAY_MS = 4000;

type Reader = Pick<Storage, "getItem" | "setItem">;
export const TIP_SESSION_KEY = "yf.agents-tip.session";

/** Due when the visitor has not turned it off for good (local storage) and has not seen it this session (session storage). */
export function tipDue(local: Reader | null, session: Reader | null): boolean {
  try {
    return !isHintClosed(TIP_ID, local) && session?.getItem(TIP_SESSION_KEY) !== "1";
  } catch {
    return true; // storage blocked: the bubble may show, and closing it still hides it for this page view
  }
}
function browserTipDue(): boolean {
  try {
    return tipDue(window.localStorage, window.sessionStorage);
  } catch {
    return true;
  }
}
function rememberTipSession(): void {
  try {
    window.sessionStorage.setItem(TIP_SESSION_KEY, "1");
  } catch {
    /* blocked */
  }
}

export default function GuideAvatar({ labels: L, siteUrl = "" }: { labels: AgentActionsLabels; siteUrl?: string }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const panelId = `${id}-panel`;
  const [tip, setTip] = useState(false);
  const tipEl = useRef<HTMLDivElement>(null);
  // current values for the timer below, which must not re-announce a bubble that is already up or hidden by the menu
  const live = useRef({ tip: false, open: false });
  live.current = { tip, open };
  const pose = hintPose(guideModeOfPath(pathname));
  const face = CHARACTER[pose];

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // The reminder shows after a short delay on a page that is not admin, never over the open menu, only when due, and
  // never while the consent banner is up (it waits, checking every 2 s, until the visitor has chosen).
  useEffect(() => {
    if (pathname.startsWith("/admin") || isSearchPath(pathname)) return;
    let t = window.setTimeout(function check() {
      if (document.querySelector("[data-consent-banner]")) {
        t = window.setTimeout(check, 2000);
        return;
      }
      if (live.current.tip || live.current.open) return;
      if (browserTipDue()) {
        setTip(true);
        gaEvent("agent_tip", { action: "shown" });
      }
    }, TIP_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const closeTip = (forever: boolean) => {
    // keep keyboard users in place: if focus was on a bubble button, hand it to the avatar instead of dropping it
    if (tipEl.current?.contains(document.activeElement)) button.current?.focus();
    rememberTipSession();
    if (forever) closeHint(TIP_ID);
    setTip(false);
  };

  // A search page has no twin to hand to an agent.
  if (!face || isSearchPath(pathname)) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      close(true);
    } else if (e.key === "Escape" && tip) {
      closeTip(false);
    }
  };
  return (
    <div className="guide-avatar" ref={root} onKeyDown={onKey} data-ga-source="avatar" data-guide-pose={pose} data-open={open ? "" : undefined}>
      {/* The toggle comes first so Tab moves from it into the open panel; CSS still places the panel above it. */}
      <button
        ref={button}
        type="button"
        className="guide-avatar-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        data-ga-menu=""
        aria-label={`${L.button}: ${L.menuLabel}`}
        onClick={() => {
          if (!open && tip) {
            gaEvent("agent_tip", { action: "open_menu" });
            closeTip(false);
          }
          if (open) close(false);
          else setOpen(true);
        }}
      >
        <img className="guide-avatar-face" src={face.src} alt="" width={face.width} height={face.height} decoding="async" />
      </button>
      {tip && !open ? (
        <div className="guide-avatar-tip" ref={tipEl} role="note" aria-label={L.tipLabel}>
          <p className="guide-avatar-tip-text">{L.tip}</p>
          <div className="guide-avatar-tip-actions">
            <button type="button" className="btn" data-ga-tip="close" onClick={() => closeTip(false)}>
              {L.tipGotIt}
            </button>
            <button type="button" className="btn" data-ga-tip="turn_off" onClick={() => closeTip(true)}>
              {L.tipOff}
            </button>
          </div>
        </div>
      ) : null}
      <div id={panelId} className="export-panel guide-avatar-panel" role="region" aria-label={L.menuLabel} hidden={!open}>
        <p className="agent-block-title">{L.title}</p>
        <AgentRows key={open ? "open" : "closed"} pathname={pathname} siteUrl={siteUrl} labels={L} />
        <button type="button" className="export-close" data-ga-agent="close_menu" onClick={() => close(true)}>
          {L.close}
        </button>
      </div>
    </div>
  );
}
