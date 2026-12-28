import { describe, expect, it } from "vitest";
import { SHARE_NETWORKS, shareHref } from "@/components/share/share-links";

// A URL and a title with reserved characters, so a missing or wrong encoding shows up in the decoded parameters.
const URL_ = "https://yotamfromm.dev/together/posts/vibe-coding-real-price/?a=1&b=2#x";
const TITLE = "המחיר האמיתי & ? # של וייב קודינג";

const params = (href: string) => new URL(href).searchParams;

describe("share links (2026-11-03)", () => {
  it("lists the six networks in order", () => {
    expect(SHARE_NETWORKS).toEqual(["whatsapp", "facebook", "linkedin", "x", "telegram", "email"]);
  });
  it("each network's parameters decode to the full URL and title", () => {
    expect(params(shareHref("whatsapp", URL_, TITLE)).get("text")).toBe(`${TITLE} ${URL_}`);
    expect(params(shareHref("facebook", URL_, TITLE)).get("u")).toBe(URL_);
    expect(params(shareHref("linkedin", URL_, TITLE)).get("url")).toBe(URL_);
    const x = params(shareHref("x", URL_, TITLE));
    expect([x.get("url"), x.get("text")]).toEqual([URL_, TITLE]);
    const tg = params(shareHref("telegram", URL_, TITLE));
    expect([tg.get("url"), tg.get("text")]).toEqual([URL_, TITLE]);
    const mail = shareHref("email", URL_, TITLE);
    expect(mail.startsWith("mailto:?")).toBe(true);
    const q = new URLSearchParams(mail.slice("mailto:?".length));
    expect([q.get("subject"), q.get("body")]).toEqual([TITLE, `${TITLE}\n${URL_}`]);
  });
  it("uses each network's own https share endpoint", () => {
    expect(new URL(shareHref("whatsapp", URL_, TITLE)).origin).toBe("https://wa.me");
    expect(new URL(shareHref("facebook", URL_, TITLE)).pathname).toBe("/sharer/sharer.php");
    expect(new URL(shareHref("linkedin", URL_, TITLE)).pathname).toBe("/sharing/share-offsite/");
    expect(new URL(shareHref("x", URL_, TITLE)).pathname).toBe("/intent/post");
    expect(new URL(shareHref("telegram", URL_, TITLE)).pathname).toBe("/share/url");
  });
});
