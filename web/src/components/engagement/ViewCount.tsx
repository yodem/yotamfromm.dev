"use client";

// ViewCount (spec P6): "N views" / "N צפיות" for one item. Pages are static, so the number is loaded in the browser.
//   <ViewCount mode slug track />  on the item page: records this view (once per page load), then shows the total.
//   <ViewCount mode slug />        in lists: read only. Every ViewCount mounted in the same tick shares ONE request.
// Renders nothing until the number is known, and nothing at all when view counts are not configured (no "0 צפיות"
// on a site without a database) or JavaScript is off. Unstyled: class names only.
import { useEffect, useState } from "react";
import { viewsLabel } from "@/lib/views/label";

const API = "/api/views/";

type Mode = "developer" | "together" | "philosopher";
type Result = number | null; // null: not configured or unavailable

const known = new Map<string, Promise<Result>>();
const tracked = new Map<string, Promise<Result>>();
let pending: Map<string, (r: Result) => void> | null = null;
let enabled: Promise<boolean> | null = null;

/** Whether view counts are on: the proxy marks page responses with x-views: 1 (asked once per page load, HEAD on
 * the page itself), so a site without a database never makes a failing /api/views request. */
export function viewsOn(): Promise<boolean> {
  enabled ??= fetch(window.location.pathname, { method: "HEAD", credentials: "same-origin" })
    .then((r) => r.headers.get("x-views") === "1")
    .catch(() => false);
  return enabled;
}

function flush() {
  const batch = pending!;
  pending = null;
  const keys = [...batch.keys()];
  for (let i = 0; i < keys.length; i += 50) {
    const chunk = keys.slice(i, i + 50);
    fetch(`${API}?items=${encodeURIComponent(chunk.join(","))}`, { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? (r.json() as Promise<{ counts?: Record<string, number> }>) : null))
      .catch(() => null)
      .then((body) => {
        for (const k of chunk) {
          const n = body?.counts?.[k];
          batch.get(k)!(typeof n === "number" ? n : null);
        }
      });
  }
}

/** Read one item's total; reads from the same tick are merged into one GET. */
export function readViews(key: string): Promise<Result> {
  let p = known.get(key);
  if (!p) {
    p = new Promise<Result>((resolve) => {
      if (!pending) {
        pending = new Map();
        setTimeout(flush, 0);
      }
      pending.set(key, resolve);
    });
    known.set(key, p);
  }
  return p;
}

/** Record this page view once per page load (React strict mode and remounts included), then return the total. */
function track(mode: Mode, slug: string): Promise<Result> {
  const key = `${mode}/${slug}`;
  let p = tracked.get(key);
  if (!p) {
    p = fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ mode, slug }),
    })
      .then((r) => (r.ok ? (r.json() as Promise<{ views?: number }>) : null))
      .then((b) => (typeof b?.views === "number" ? b.views : null))
      .catch(() => null);
    tracked.set(key, p);
    known.set(key, p);
  }
  return p;
}

export interface ViewCountProps {
  mode: Mode;
  /** The page's language for the label (default Hebrew). */
  locale?: "he" | "en";
  slug: string;
  /** True on the item's own page: this load counts as a view. */
  track?: boolean;
  className?: string;
}

export function ViewCount({ mode, slug, track: count = false, className, locale = "he" }: ViewCountProps) {
  const [views, setViews] = useState<Result>(null);
  useEffect(() => {
    let live = true;
    viewsOn()
      .then((on): Promise<Result> => (!on ? Promise.resolve(null) : count ? track(mode, slug) : readViews(`${mode}/${slug}`)))
      .then((n) => {
        if (live) setViews(n);
      });
    return () => {
      live = false;
    };
  }, [mode, slug, count]);
  if (views == null || views <= 0) return null;
  return (
    <span className={className ? `view-count ${className}` : "view-count"} data-views={views}>
      {viewsLabel(views, locale)}
    </span>
  );
}

export default ViewCount;
