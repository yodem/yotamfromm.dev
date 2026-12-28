"use client";

// "לסוכנים" (r8 G3, R-TE-11): the small menu every page offers agents and the people who feed them: copy the page as
// Markdown, open its .md twin, open /llms.txt, open the page in Claude or ChatGPT and (only where
// lib/agents/page-twins.ts allows) download Word: the rows of AgentRows, the same as the contents-column block.
// - A disclosure (button + region) like the export panel: Tab walks the actions, Escape closes and returns focus,
//   a click outside closes. Results are announced in a polite live region.
// - The twins come from pageTwins(pathname); this component names no mode and no route. It is mounted by the guide
//   avatar (B10). The existing ExportPanel stays as the fuller export control on content pages (not folded in).
// - Without JS the links (.txt, Word) still work as plain anchors only once the menu is open, so nothing depends on it;
//   the twins stay linked in <head>.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { AgentActionsLabels } from "@/lib/agents/export-copy";
import AgentRows from "./AgentRows";
import "./agent-block.css";
import "./export.css";

export interface AgentActionsProps {
  /** The page path ("/philosopher/posts/x/"). */
  pathname: string;
  labels: AgentActionsLabels;
  /** The site's absolute origin, for the "Open in" prompts. */
  siteUrl?: string;
}

export default function AgentActions({ pathname, labels: L, siteUrl = "" }: AgentActionsProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const panelId = `${id}-panel`;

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

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      close(true);
    }
  };

  return (
    <div className="export agent-actions" ref={root} onKeyDown={onKey} data-ga-source="contents_block">
      <button
        ref={button}
        type="button"
        className="export-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        data-ga-menu=""
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        {L.button}
      </button>
      <div id={panelId} className="export-panel" role="region" aria-label={L.menuLabel} hidden={!open}>
        <p className="agent-block-title">{L.title}</p>
        <AgentRows key={open ? "open" : "closed"} pathname={pathname} siteUrl={siteUrl} labels={L} />
        <button type="button" className="export-close" data-ga-agent="close_menu" onClick={() => close(true)}>
          {L.close}
        </button>
      </div>
    </div>
  );
}
