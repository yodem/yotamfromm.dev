import { describe, expect, it, vi } from "vitest";
import { copyView, nativeShareOrMenu } from "@/components/share/share-logic";

const DATA = { title: "t", url: "https://yotamfromm.dev/x/" };
const C = { copyLink: "העתקת קישור", copied: "הקישור הועתק", copyFailed: "ההעתקה לא הצליחה" };

describe("share menu fallbacks (review follow-up, 2026-11-03)", () => {
  it("a phone with Web Share uses the system sheet", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await nativeShareOrMenu({ coarse: true, share }, DATA)).toBe("shared");
    expect(share).toHaveBeenCalledWith(DATA);
  });
  it("a rejected system share (cancel or no target) opens the menu", async () => {
    for (const err of [new DOMException("x", "AbortError"), new DOMException("x", "NotAllowedError"), new Error("boom")]) {
      expect(await nativeShareOrMenu({ coarse: true, share: vi.fn().mockRejectedValue(err) }, DATA)).toBe("menu");
    }
  });
  it("no Web Share API, or not a phone, opens the menu without calling share", async () => {
    const share = vi.fn();
    expect(await nativeShareOrMenu({ coarse: true }, DATA)).toBe("menu");
    expect(await nativeShareOrMenu({ coarse: false, share }, DATA)).toBe("menu");
    expect(share).not.toHaveBeenCalled();
  });
  it("a failed copy shows a visible error and announces it; success changes the button and announces it", () => {
    expect(copyView("failed", C)).toEqual({ buttonLabel: C.copyLink, visibleError: C.copyFailed, live: C.copyFailed });
    expect(copyView("copied", C)).toEqual({ buttonLabel: `${C.copied} ✓`, visibleError: null, live: C.copied });
    expect(copyView("", C)).toEqual({ buttonLabel: C.copyLink, visibleError: null, live: "" });
  });
});
