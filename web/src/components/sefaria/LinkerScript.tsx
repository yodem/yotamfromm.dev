"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import "./linker.css";
import { BODY_SELECTORS, LINKER_SRC, linkerOptions, type LinkerOptions } from "./config";

declare global {
  interface Window {
    sefaria?: { link: (options: LinkerOptions) => void };
  }
}

function supportsHas(): boolean {
  try {
    return typeof CSS !== "undefined" && CSS.supports("selector(:has(a))");
  } catch {
    return false;
  }
}

function run() {
  const linker = window.sefaria;
  // Only item pages have a body container; list pages send nothing to Sefaria.
  if (!linker || !document.querySelector(BODY_SELECTORS.join(", "))) return;
  // link() builds a new #sefaria-popup on every call: drop the old one so ids stay unique after a soft navigation.
  document.querySelectorAll("#sefaria-popup").forEach((el) => el.remove());
  try {
    linker.link(linkerOptions(supportsHas()));
  } catch {
    // The linker is an enhancement: the page reads the same without it.
  }
}

/**
 * Mounted by the philosopher and together root layouts only (H4-14). Loads Sefaria's script after the page has
 * loaded (H4-15: lazyOnload, so no layout shift; it only wraps existing text in inline links) and re-links on soft
 * navigations inside the group, since the layout does not remount.
 */
export default function LinkerScript() {
  const pathname = usePathname();
  const first = useRef(true);
  const onLoad = useCallback(() => run(), []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return; // the first page is linked by onLoad
    }
    run();
  }, [pathname]);

  return <Script id="sefaria-linker" src={LINKER_SRC} strategy="lazyOnload" onLoad={onLoad} />;
}
