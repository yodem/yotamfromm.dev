"use client";

// Ctrl or Cmd and K, by the key's place (event.code), so a Hebrew layout works too.
import { useEffect } from "react";
import { focusSearchField } from "./SearchField";

export default function SearchShortcut({ href }: { href: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyK" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (!focusSearchField()) window.location.assign(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href]);
  return null;
}
