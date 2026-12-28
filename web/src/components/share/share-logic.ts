// The share menu's decisions as pure functions (2026-11-03), so they are tested without a DOM:
// - whether a click goes to the system share sheet or opens the menu;
// - what the copy status shows (visibly and to the live region).
export interface ShareEnv {
  /** A phone: a coarse pointer. */
  coarse: boolean;
  /** navigator.share, when the browser has it. */
  share?: (data: { title: string; url: string }) => Promise<void>;
}

/**
 * "shared" when the system sheet completed; "menu" otherwise: not a phone, no Web Share API, or the sheet threw for
 * any reason (cancelled, or no share target on the device), so Copy link is always reachable.
 */
export async function nativeShareOrMenu(env: ShareEnv, data: { title: string; url: string }): Promise<"shared" | "menu"> {
  if (!env.coarse || typeof env.share !== "function") return "menu";
  try {
    await env.share(data);
    return "shared";
  } catch {
    return "menu";
  }
}

export type CopyStatus = "" | "copied" | "failed";

/** The copy button label, the visible error line (only on failure) and the live-region text for a status. */
export function copyView(status: CopyStatus, C: { copyLink: string; copied: string; copyFailed: string }) {
  return {
    buttonLabel: status === "copied" ? `${C.copied} ✓` : C.copyLink,
    visibleError: status === "failed" ? C.copyFailed : null,
    live: status === "copied" ? C.copied : status === "failed" ? C.copyFailed : "",
  };
}
