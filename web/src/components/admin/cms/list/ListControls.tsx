"use client";
// Progressive enhancement for a collection list (G23). Everything works without JS (plain GET filters, a plain
// POST bulk form); with JS: "/" jumps to search, a select-all box, a live count of the selection, and a confirm
// before a batch goes to the trash.
import { useEffect, useRef, useState } from "react";

const rowBoxes = (form: HTMLFormElement) =>
  Array.from(form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="id"]'));

/** The header checkbox: selects or clears every row on this page. Rendered only once hydrated. */
export function SelectAll({ formId, label }: { formId: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const sync = () => {
      const boxes = rowBoxes(form);
      const on = boxes.filter((b) => b.checked).length;
      if (ref.current) {
        ref.current.checked = boxes.length > 0 && on === boxes.length;
        ref.current.indeterminate = on > 0 && on < boxes.length;
      }
    };
    form.addEventListener("change", sync);
    sync();
    return () => form.removeEventListener("change", sync);
  }, [formId, ready]);
  if (!ready) return null;
  return (
    <input
      ref={ref}
      type="checkbox"
      className="cms-check"
      aria-label={label}
      onChange={(e) => {
        const form = document.getElementById(formId) as HTMLFormElement | null;
        if (!form) return;
        for (const b of rowBoxes(form)) b.checked = e.currentTarget.checked;
        form.dispatchEvent(new Event("change", { bubbles: true }));
      }}
    />
  );
}

/**
 * The bulk bar's live line and keyboard shortcut. `selected` and `confirmTrash` are templates with {n}.
 * Refuses an empty submit with a message instead of a round trip.
 */
export function BulkLive({
  formId,
  searchId,
  selected,
  confirmTrash,
  noneSelected,
}: {
  formId: string;
  searchId: string;
  selected: string;
  confirmTrash: string;
  noneSelected: string;
}) {
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const search = document.getElementById(searchId) as HTMLInputElement | null;
      if (search) {
        e.preventDefault();
        search.focus();
        search.select();
      }
    };
    document.addEventListener("keydown", onKey);
    if (!form) return () => document.removeEventListener("keydown", onKey);
    const count = () => {
      setN(rowBoxes(form).filter((b) => b.checked).length);
      setMsg("");
    };
    const onSubmit = (e: SubmitEvent) => {
      const submitter = e.submitter as HTMLButtonElement | null;
      if (submitter?.dataset.single) return; // a one-row button carries its own id
      const chosen = rowBoxes(form).filter((b) => b.checked).length;
      if (chosen === 0) {
        e.preventDefault();
        setMsg(noneSelected);
        return;
      }
      const action = (form.elements.namedItem("action") as HTMLSelectElement | null)?.value;
      if (action === "trash" && !window.confirm(confirmTrash.replace("{n}", String(chosen)))) e.preventDefault();
    };
    form.addEventListener("change", count);
    form.addEventListener("submit", onSubmit);
    count();
    return () => {
      document.removeEventListener("keydown", onKey);
      form.removeEventListener("change", count);
      form.removeEventListener("submit", onSubmit);
    };
  }, [formId, searchId, confirmTrash, noneSelected]);
  return (
    <p className="cms-live" role="status" aria-live="polite">
      {msg || (n > 0 ? selected.replace("{n}", String(n)) : "")}
    </p>
  );
}
