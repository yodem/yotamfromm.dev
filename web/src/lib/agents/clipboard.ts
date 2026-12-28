// Copy to the clipboard with a fallback (r10 F302). navigator.clipboard exists only in secure contexts (https, localhost):
// on a plain-http review link it is missing, and it can also reject (no permission, no focus). The fallback is a hidden
// textarea plus document.execCommand("copy"), which works without the async API. Client code only.

/** The text copied the old way. Restores the focus and the selection the reader had. */
function legacyCopy(text: string): boolean {
  if (typeof document === "undefined" || typeof document.execCommand !== "function") return false;
  const active = document.activeElement as HTMLElement | null;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.setAttribute("aria-hidden", "true");
  ta.tabIndex = -1;
  ta.style.position = "fixed";
  ta.style.insetBlockStart = "0";
  ta.style.insetInlineStart = "0";
  ta.style.opacity = "0";
  ta.style.pointerEvents = "none";
  document.body.appendChild(ta);
  let ok = false;
  try {
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    ta.remove();
    active?.focus?.({ preventScroll: true });
  }
  return ok;
}

/** True when the text reached the clipboard: the async API first, then the textarea fallback. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the fallback */
  }
  return legacyCopy(text);
}

// The Markdown twin is fetched ahead (on hover or focus), so the click itself has the text in hand: the fallback needs
// the click's user activation, which a slow fetch could outlive.
const fetched = new Map<string, string>();

export async function fetchText(url: string): Promise<string | null> {
  const hit = fetched.get(url);
  if (hit !== undefined) return hit;
  try {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) return null;
    const text = await res.text();
    fetched.set(url, text);
    return text;
  } catch {
    return null;
  }
}

export const prefetchText = (url: string): void => {
  void fetchText(url);
};
