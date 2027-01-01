// The words of a search never stay in the address, where any script on the page reads them. They live in history.state,
// beside what Next keeps there, so a reload and Back bring them again. An address may still arrive with "#q=" (a shared
// one, the phone menu): it is read and removed at once.
const KEY = "siteSearch";
const MAX = 200;

const bare = () => window.location.pathname + window.location.search;

/** Writes the words beside the state and takes the fragment off the address. The prototype's own replaceState: a tag
 * that wraps history.replaceState hears nothing of it, neither the words nor the address it had. */
export function keepWords(words: string): void {
  History.prototype.replaceState.call(window.history, { ...window.history.state, [KEY]: words }, "", bare());
}

/** The words this history entry holds, or null when it holds none. */
export function keptWords(): string | null {
  const kept = (window.history.state as Record<string, unknown> | null)?.[KEY];
  return typeof kept === "string" ? kept : null;
}

/** The words of "#q=…", moved out of the address; null when the address has no "#q=". */
export function takeWords(): string | null {
  const raw = /^#q=(.*)$/.exec(window.location.hash)?.[1];
  if (raw === undefined) return null;
  let words = "";
  try {
    words = decodeURIComponent(raw).slice(0, MAX);
  } catch {
    /* a broken address has no words */
  }
  keepWords(words);
  return words;
}

/** Next noted the address it loaded, fragment and all, and could write it back. Handing it the clean one through its
 * own replaceState (which adds its keys again) replaces that note. Call it once Next has patched history. */
export function tellRouter(): void {
  const { __NA, __PRIVATE_NEXTJS_INTERNALS_TREE, ...mine } = (window.history.state ?? {}) as Record<string, unknown>;
  void __NA;
  void __PRIVATE_NEXTJS_INTERNALS_TREE;
  window.history.replaceState(mine, "", bare());
}
