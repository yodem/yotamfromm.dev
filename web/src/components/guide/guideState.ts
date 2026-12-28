// Which guide hints this visitor has closed (r6 G21: dismissible, remembered per visitor). One localStorage key per
// hint id. Every read and write is wrapped: storage can be missing or throw (private windows, blocked site data,
// thumbnails), and then a hint simply shows again next visit. Nothing here is shared or sent anywhere.

export const HINT_KEY_PREFIX = "yf.guide.closed.";
/** Fired on window after a hint is closed, so other copies of the same hint on the page close too. */
export const HINT_EVENT = "yf-guide-hint";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** A hint id is a short slug; anything else is rejected so a key can never be built from arbitrary text. */
export function hintKey(id: string): string {
  if (!/^[a-z0-9][a-z0-9:_-]{0,79}$/.test(id)) throw new Error(`guide hint id must be a short slug, not "${id}"`);
  return HINT_KEY_PREFIX + id;
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function isHintClosed(id: string, storage: StorageLike | null = browserStorage()): boolean {
  try {
    return storage?.getItem(hintKey(id)) === "1";
  } catch {
    return false;
  }
}

/** Remembers the close. Returns false when it could not be stored (the hint still closes for this page view). */
export function closeHint(id: string, storage: StorageLike | null = browserStorage()): boolean {
  let stored = false;
  try {
    storage?.setItem(hintKey(id), "1");
    stored = Boolean(storage);
  } catch {
    stored = false;
  }
  try {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(HINT_EVENT, { detail: id }));
  } catch {
    /* no window events: nothing else to sync */
  }
  return stored;
}

/** useSyncExternalStore subscribe: storage changes in other tabs and closes on this page. */
export function subscribeHints(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(HINT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(HINT_EVENT, onChange);
  };
}
