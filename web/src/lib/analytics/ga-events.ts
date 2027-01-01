// One GA4 event helper: page context on every event, an internal-traffic flag, and the consent gate.
// Pure functions over injected browser objects (WindowLike/StorageLike), testable without a DOM.
//   - The gate is in memory: loadGa sets window["ga-disable-<id>"] = false, revokeGa sets it true. An event is sent only
//     when gtag is a function and that flag is false, so a reader who withdrew consent sends nothing, and blocked
//     storage does not silence a reader who accepted.
//   - Context (mode, type, series, language) always wins over what a caller passes.
//   - page_location is the address without its fragment, not cut to 100 characters.
//   - Pages marked [data-ga-skip] (drafts) send nothing. Nothing here throws.
import { CONSENT_KEY, configuredGaId, withoutFragment, type StorageLike, type WindowLike } from "@/components/engagement/AnalyticsCore";
import { modeOfPath } from "@/lib/modes";

export type GaContext = {
  content_mode: "developer" | "philosopher" | "together" | "site";
  content_type: string;
  series?: string;
  content_language: "he" | "en";
};

type Attr = { getAttribute(n: string): string | null };

export interface DocLike {
  querySelector(sel: string): Attr | null;
  documentElement?: { lang?: string };
}

export interface GaEnv {
  win: WindowLike;
  storage: StorageLike | null;
  doc: DocLike;
  pathname: string;
  /** The full address; its fragment is never sent. */
  href?: string;
  /** The measurement id; default is the build's NEXT_PUBLIC_GA_ID. */
  id?: string | null;
}

export const INTERNAL_KEY = "ga-internal";
const MODES = ["developer", "philosopher", "together"] as const;
const MAX_VALUE = 100;

export function markInternal(storage: StorageLike | null | undefined): void {
  try {
    storage?.setItem(INTERNAL_KEY, "1");
  } catch {
    /* storage blocked */
  }
}

/** Pure: does a storage event on this key with this new value withdraw consent? A null key (the storage was cleared)
 *  does; so does CONSENT_KEY with a value that is not a granted choice (null = removed). Other keys do not. */
export function consentChangeRevokes(key: string | null, newValue: string | null): boolean {
  if (key === null) return true;
  if (key !== CONSENT_KEY) return false;
  if (!newValue) return true;
  try {
    return (JSON.parse(newValue) as { choice?: unknown })?.choice !== "granted";
  } catch {
    return true;
  }
}

export function clearInternal(storage: StorageLike | null | undefined): void {
  try {
    storage?.removeItem(INTERNAL_KEY);
  } catch {
    /* storage blocked */
  }
}

export function isInternal(storage: StorageLike | null | undefined): boolean {
  try {
    return storage?.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
}

/** What ?ga_internal says: "0" clears the flag; anything else (or absent) does nothing. Only an admin page sets it. */
export function internalParamOf(search: string): "clear" | null {
  try {
    const v = new URLSearchParams(search).get("ga_internal");
    return v === "0" ? "clear" : null;
  } catch {
    return null;
  }
}

const langOf = (raw: string | null | undefined): "he" | "en" => ((raw ?? "").toLowerCase().startsWith("en") ? "en" : "he");

export function contextFrom(doc: DocLike, pathname: string): GaContext {
  const el = doc.querySelector("[data-ga-mode]");
  if (el) {
    const mode = el.getAttribute("data-ga-mode");
    const series = el.getAttribute("data-ga-series");
    return {
      content_mode: (MODES as readonly string[]).includes(mode ?? "") ? (mode as GaContext["content_mode"]) : "site",
      content_type: el.getAttribute("data-ga-type") || "page",
      ...(series ? { series } : {}),
      content_language: langOf(el.getAttribute("data-ga-lang") ?? doc.documentElement?.lang),
    };
  }
  return {
    content_mode: modeOfPath(pathname) ?? "site",
    content_type: "page",
    content_language: langOf(doc.documentElement?.lang),
  };
}

function defaultEnv(): GaEnv {
  let storage: StorageLike | null = null;
  try {
    storage = window.localStorage;
  } catch {
    /* blocked */
  }
  return { win: window as unknown as WindowLike, storage, doc: document as unknown as DocLike, pathname: location.pathname, href: location.href };
}

/** Sends a GA4 event with page context. Only after consent is loaded in this page; never throws. Returns true when
 *  it called gtag (the event passed the gate), false otherwise. */
export function gaEvent(name: string, params: Record<string, string> = {}, env?: GaEnv): boolean {
  try {
    const e = env ?? defaultEnv();
    const id = e.id !== undefined ? e.id : configuredGaId();
    if (!id || typeof e.win.gtag !== "function" || e.win[`ga-disable-${id}`] !== false) return false;
    if (e.doc.querySelector("[data-ga-skip]")) return false;
    const merged: Record<string, string> = {
      ...params,
      ...(contextFrom(e.doc, e.pathname) as Record<string, string | undefined>),
      ...(isInternal(e.storage) ? { traffic_type: "internal" } : {}),
    } as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(merged)) if (v !== undefined) out[k] = String(v).slice(0, MAX_VALUE);
    // set on every event, so the tag never fills it from the address itself (the words of a search are in the fragment)
    if (e.href) out.page_location = withoutFragment(e.href);
    e.win.gtag("event", name, out);
    return true;
  } catch {
    /* analytics must never break the page */
    return false;
  }
}

/** The feed path ("/rss/x.xml") when href points at a site /rss/ URL, else null. Query and hash are dropped. */
export function rssFeedOf(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    const b = new URL(base);
    if (u.origin !== b.origin) return null;
    return u.pathname.startsWith("/rss/") ? u.pathname : null;
  } catch {
    return null;
  }
}
