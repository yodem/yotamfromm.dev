// The Sefaria Linker v3 (H4-14..16): turns citations of Jewish texts ("קהלת ז, יח") inside the body of a philosopher
// or together item into links to Sefaria, with a Hebrew popup. Pure data, so the CSP and the tests read the same
// values the component uses. Docs: https://github.com/Sefaria/Sefaria-Project/wiki/Sefaria-Auto-Linker-v3

/** The one host the linker talks to: its script, /api/find-refs, /api/async/<task> and /api/websites/<host>. */
export const SEFARIA_ORIGIN = "https://www.sefaria.org";
export const LINKER_SRC = `${SEFARIA_ORIGIN}/linker.v3.js`;

/**
 * The popup's own <style> @imports its fonts (Crimson Text, Frank Ruhl Libre, Heebo) from Google Fonts: the stylesheet
 * host and the font-file host. Checked against linker.v3.js (2026-10-23): it opens no iframe (frame-src not needed) and
 * its only image is the Sefaria logo as a data: URI (img-src already allows data:).
 */
export const LINKER_STYLE_ORIGIN = "https://fonts.googleapis.com";
export const LINKER_FONT_ORIGIN = "https://fonts.gstatic.com";

/** The article and post body containers (philosopher Reader, together post, the shared ItemPage). */
export const BODY_SELECTORS = [".read-body", ".bt-prose", ".item-body"] as const;
const BODY = BODY_SELECTORS.join(", ");

// v3 ignores `selector` (deprecated) and scopes with `excludeFromLinking`, which it tests against every ancestor of a
// text node. So "everything that is neither a body container, inside one, nor an ancestor of one": the header, nav,
// abstract, tags, comments and footer are excluded, while html/body/main/article (ancestors) are not.
export const EXCLUDE_WITH_HAS = `:not(${BODY}):not(:is(${BODY}) *):not(:has(${BODY}))`;
// Browsers without :has() (matches() would throw): name the regions instead.
export const EXCLUDE_FALLBACK = "header, nav, footer, aside, [role=dialog], .read-abstract, .bt-abstract, .abstract, .read-tags, .item-tags, .read-glosses, .read-trail";

export type LinkerOptions = {
  interfaceLang: "hebrew";
  contentLang: "hebrew";
  mode: "popup-click";
  excludeFromLinking: string;
};

/** Hebrew interface and texts; popups open on click (keyboard and touch friendly; below 700px the linker uses plain links). */
export function linkerOptions(hasSupported: boolean): LinkerOptions {
  return {
    interfaceLang: "hebrew",
    contentLang: "hebrew",
    mode: "popup-click",
    excludeFromLinking: hasSupported ? EXCLUDE_WITH_HAS : EXCLUDE_FALLBACK,
  };
}
