// Google Analytics 4 behind consent (spec P7). Pure functions over injected browser objects, so they are testable
// without a DOM. Rules:
//   - OFF unless NEXT_PUBLIC_GA_ID is a GA4 measurement id ("G-…").
//   - Nothing from Google is loaded before the reader accepts. Declining (or ignoring the banner) loads nothing.
//   - Consent Mode v2: every consent type defaults to "denied"; accepting grants analytics_storage only. The ad types
//     stay denied, Google signals and ad personalisation are off.
//   - Withdrawing is as easy as accepting: it sets the consent back to denied, disables the tag and deletes _ga cookies.

import { isSearchPath } from "../../lib/search/paths";

export const GA_SRC = "https://www.googletagmanager.com/gtag/js";
export const CONSENT_KEY = "analytics-consent";
/** A choice is asked again after a year. */
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
/** Fired on window to reopen the banner (ConsentSettings on the privacy page). */
export const CONSENT_OPEN_EVENT = "analytics-consent:open";

const GA_ID = /^G-[A-Z0-9]{4,16}$/;

export type ConsentChoice = "granted" | "denied";

/** The measurement id when it is set and well formed, else null (analytics off). */
export function gaIdFrom(raw: string | undefined | null): string | null {
  const id = (raw ?? "").trim();
  return GA_ID.test(id) ? id : null;
}

/** Read at build time for static pages (NEXT_PUBLIC_*): the value the build was made with. */
export const configuredGaId = (): string | null => gaIdFrom(process.env.NEXT_PUBLIC_GA_ID);

export const CONSENT_DEFAULT = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The stored choice, or null when there is none, it is unreadable, or it is older than a year. Never throws. */
export function readConsent(storage: StorageLike | null | undefined, now = Date.now()): ConsentChoice | null {
  try {
    const raw = storage?.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { choice?: unknown; at?: unknown };
    if (v.choice !== "granted" && v.choice !== "denied") return null;
    const at = typeof v.at === "number" ? v.at : NaN;
    if (!Number.isFinite(at) || now - at > CONSENT_MAX_AGE_MS || at > now + 60_000) return null;
    return v.choice;
  } catch {
    return null;
  }
}

/** Stores the choice (only the choice and when). Never throws: private windows can refuse storage. */
export function writeConsent(storage: StorageLike | null | undefined, choice: ConsentChoice, now = Date.now()): void {
  try {
    storage?.setItem(CONSENT_KEY, JSON.stringify({ v: 1, choice, at: now }));
  } catch {
    /* the choice then lasts for this page only */
  }
}

/** What the page does on load for a stored choice: load GA only on "granted", ask when there is no choice. */
export function actionFor(choice: ConsentChoice | null): "load" | "ask" | "nothing" {
  return choice === "granted" ? "load" : choice == null ? "ask" : "nothing";
}

/** The address without its fragment. */
export const withoutFragment = (url: string): string => url.split("#")[0];

type Gtag = (...args: unknown[]) => void;

export interface WindowLike {
  dataLayer?: unknown[];
  gtag?: Gtag;
  [key: string]: unknown;
}

export interface ScriptLike {
  async: boolean;
  src: string;
  id: string;
}

export interface DocumentLike {
  createElement(tag: "script"): ScriptLike;
  getElementById(id: string): unknown;
  head: { appendChild(node: ScriptLike): unknown };
  cookie: string;
  location?: { hostname: string };
}

const SCRIPT_ID = "ga4-gtag";

function ensureGtag(win: WindowLike): Gtag {
  win.dataLayer = win.dataLayer ?? [];
  if (!win.gtag) {
    const layer = win.dataLayer;
    // gtag.js reads the `arguments` object itself, not an array, from the data layer.
    win.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
  }
  return win.gtag;
}

// The tag's own switch, ga-disable-<id>, follows two things: the reader's consent on this page, and whether a search
// page is on screen (there GA4 is off: what a reader types is not measured, and the privacy line says so).
const consentKey = (gaId: string) => `ga-consent-${gaId}`;
const HELD = "ga-held";
const setSwitch = (gaId: string, win: WindowLike): void => {
  win[`ga-disable-${gaId}`] = win[HELD] === true || win[consentKey(gaId)] !== true;
};

/** Keeps the tag off until the returned function is called, which puts back what consent then says. */
export function holdGa(gaId: string, win: WindowLike): () => void {
  win[HELD] = true;
  setSwitch(gaId, win);
  return () => {
    win[HELD] = false;
    setSwitch(gaId, win);
  };
}

/** loadGa, except on a search page: there the tag is not even loaded; it loads on the next page. */
export function loadGaOn(pathname: string, gaId: string, win: WindowLike, doc: DocumentLike, opts?: { internal?: boolean }): void {
  if (!isSearchPath(pathname)) loadGa(gaId, win, doc, opts);
}

/**
 * After consent only: Consent Mode defaults (all denied), the analytics grant, the config, then gtag.js itself.
 * Idempotent: a second call does not add a second script. `internal` marks this browser's traffic (Yotam's own).
 */
export function loadGa(gaId: string, win: WindowLike, doc: DocumentLike, opts?: { internal?: boolean }): void {
  if (!gaIdFrom(gaId)) return;
  win[consentKey(gaId)] = true;
  setSwitch(gaId, win);
  const gtag = ensureGtag(win);
  if (doc.getElementById(SCRIPT_ID)) {
    gtag("consent", "update", { analytics_storage: "granted" });
    if (opts?.internal) gtag("set", { traffic_type: "internal" });
    return;
  }
  gtag("consent", "default", { ...CONSENT_DEFAULT });
  gtag("consent", "update", { analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", gaId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...(opts?.internal ? { traffic_type: "internal" } : {}),
  });
  const s = doc.createElement("script");
  s.async = true;
  s.id = SCRIPT_ID;
  s.src = `${GA_SRC}?id=${encodeURIComponent(gaId)}`;
  doc.head.appendChild(s);
}

/** Withdrawal: consent back to denied, the tag disabled for the rest of the page, and the _ga cookies deleted. */
export function revokeGa(gaId: string, win: WindowLike, doc: DocumentLike): void {
  win[consentKey(gaId)] = false;
  setSwitch(gaId, win);
  if (win.gtag) win.gtag("consent", "update", { ...CONSENT_DEFAULT });
  const host = doc.location?.hostname ?? "";
  const parts = host.split(".");
  // GA sets its cookies on the widest domain it can: try the host and each parent domain.
  const domains = ["", ...parts.slice(0, -1).map((_, i) => parts.slice(i).join("."))];
  for (const pair of doc.cookie.split(";")) {
    const name = pair.split("=")[0]?.trim();
    if (!name || !/^_ga(_|$)|^_gid$|^_gat/.test(name)) continue;
    for (const d of domains) {
      doc.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ""}`;
    }
  }
}

/** One stay on one route. `id` grows with every route change, so two visits to the same path are two visits. */
export interface Visit {
  path: string | null;
  id: number;
}

/** The visit the current render belongs to: the same object while the path is unchanged, a new id when it changes. */
export const visitOf = (last: Visit, path: string | null): Visit => (last.path === path ? last : { path, id: last.id + 1 });

/**
 * Whether the consent question may be on screen. Only the home has a hero to protect; there, only once the hero of this
 * very visit was passed (`passedVisit` is the id watchPastHero reported for), so nothing carries over from another route
 * or an earlier stay.
 */
export const mayAsk = (visit: Visit, passedVisit: number | null): boolean => visit.path !== "/" || passedVisit === visit.id;

/** The parts of the page watchPastHero reads (so it runs in a unit test without a browser). */
export interface HeroDoc {
  querySelector(sel: string): Element | null;
  documentElement: { scrollHeight: number; clientHeight: number };
}
type ObserverCtor = new (cb: (entries: { isIntersecting: boolean }[]) => void, init: { rootMargin: string }) => { observe(el: Element): void; disconnect(): void };

/**
 * Tells `onChange(true)` when the consent question may show. On a page with the home hero that is once the hero has left
 * the lower half of the screen, where the banner sits (rootMargin cuts the root to that half), so the question never
 * covers the verse; scrolling back up tells `false` again. A page without a hero, or too short to scroll, or a browser without IntersectionObserver, asks at once.
 * Returns the cleanup.
 */
export function watchPastHero(doc: HeroDoc, Observer: ObserverCtor | undefined, onChange: (past: boolean) => void): () => void {
  const hero = doc.querySelector(".home-hero");
  const { scrollHeight, clientHeight } = doc.documentElement;
  if (!hero || !Observer || scrollHeight <= clientHeight) {
    onChange(true);
    return () => {};
  }
  const seen = new Observer((entries) => onChange(!entries[entries.length - 1].isIntersecting), { rootMargin: "-50% 0px 0px 0px" });
  seen.observe(hero);
  return () => seen.disconnect();
}
