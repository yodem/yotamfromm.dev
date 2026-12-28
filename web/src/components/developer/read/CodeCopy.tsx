"use client";

// The copy button on every code and prompt block of a developer page (r12 B, R-DW-05). The server HTML has an empty
// slot in each block's bar (shape.ts); after hydration this component portals one button into each slot, so without
// JavaScript there is no button that does nothing. A click copies the block's code exactly (code.textContent of the original), the button
// reads "Copied" for about two seconds, and one polite live region says what was copied.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copyText } from "@/lib/agents/clipboard";
import { READ } from "./copy";

const COPY = "M9 9h10v11H9zM5 15V4h10";
const DONE = "M5 12.5l4.5 4.5L19 7.5";

function Button({ slot, onResult }: { slot: HTMLElement; onResult: (msg: string) => void }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const label = slot.dataset.copySlot ?? READ.copy;
  const copy = async () => {
    // a prompt shown with its lines joined keeps its original text in a hidden source element
    const fig = slot.closest("figure");
    const code = fig?.querySelector("code.dr-code-src") ?? fig?.querySelector("pre code");
    const ok = code ? await copyText(code.textContent ?? "") : false;
    setState(ok ? "done" : "failed");
    onResult(ok ? READ.copiedLive(label) : READ.copyFailedLive);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  const text = state === "done" ? READ.copied : state === "failed" ? READ.copyFailed : READ.copy;
  return (
    <button type="button" className="dr-copy" data-state={state} onClick={copy}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={state === "done" ? DONE : COPY} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{text}</span>
      {state === "idle" ? <span className="sr-only"> {label}</span> : null}
    </button>
  );
}

export default function CodeCopy({ rootId }: { rootId: string }) {
  const [slots, setSlots] = useState<HTMLElement[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (root) setSlots(Array.from(root.querySelectorAll<HTMLElement>("[data-copy-slot]")));
  }, [rootId]);
  const announce = (msg: string) => {
    // the same message twice in a row is still announced
    setMessage("");
    requestAnimationFrame(() => setMessage(msg));
  };
  return (
    <>
      <p className="sr-only" aria-live="polite" role="status">
        {message}
      </p>
      {slots.map((slot, i) => createPortal(<Button slot={slot} onResult={announce} />, slot, `copy-${i}`))}
    </>
  );
}
