# Accessibility pass: scene-toggle prototype (2026-10-21)

Target: `prototype/toggle/` (throwaway, no dependencies). Method: headless Chrome driven over the DevTools protocol,
with real key events (`Input.dispatchKeyEvent`), Chrome's accessibility tree (`Accessibility.getFullAXTree`), media
emulation for `prefers-reduced-motion`, and contrast computed from the rendered colours. Re-run:
`python3 -m http.server 4500 --bind 127.0.0.1 --directory prototype/toggle` then
`node prototype/toggle/a11y-check.mjs http://127.0.0.1:4500/index.html` (motion frames: `frames-check.mjs`).
Not a substitute for a real screen reader: VoiceOver and NVDA were not run.

## Results
| Check | English | Hebrew | Verdict |
|---|---|---|---|
| Keyboard order (Tab) | toggle → עברית → English → theme → motion → hero link, then wraps | same order, which matches the RTL visual order (header controls read right to left) | pass |
| Visible focus | 2px ring on every stop, all in view (WCAG 2.4.7, 2.4.11) | same | pass |
| Enter on toggle | scene changes, focus stays on the toggle, `aria-pressed` updates | same | pass |
| Space on toggle | toggles back, focus stays, `aria-pressed` updates | same | pass |
| Accessible name (AX tree) | button "Philosopher side", pressed true/false | button "צד הפילוסוף", pressed true/false | pass: stable name, state in `aria-pressed` |
| Unnamed buttons or links | 0 | 0 | pass |
| Live region | `aria-live="polite"`: "Now showing the philosopher side" | "מוצג כעת צד הפילוסוף" | pass |
| `<html lang dir>` | en / ltr | he / rtl | pass |
| Target size | all controls at least 44×44 (WCAG 2.5.8 asks 24) | same | pass |
| Reduced motion (media query emulated) | full motion: 33 animations, longest 450ms, view-transition pseudo-elements present; reduced: 0 animations, no view transition | n/a | pass |
| Exceptions during all runs | none | none | pass |

Contrast, from computed colours (the minimums are 4.5:1 for text and 3:1 for the focus ring):

| Pair | Heading | Card text | Meta text | Active word on highlight | Inactive word | Focus ring vs header |
|---|---|---|---|---|---|---|
| dev light | 15.71 | 16.40 | 7.05 | 6.63 | 16.40 | 6.80 |
| dev dark | 15.32 | 14.25 | 7.62 | 9.73 | 14.25 | 9.05 |
| phil light | 15.80 | 16.48 | 7.20 | 7.52 | 16.48 | 7.72 |
| phil dark | 15.31 | 14.24 | 7.58 | 9.21 | 14.24 | 8.57 |

All pass AA. A first focus-ring measurement was invalid: a scripted `focus()` does not match `:focus-visible`, so it
read the default outline colour. The numbers above are from a real Tab keypress.

## Notes and gaps
- In Hebrew, one extra Tab stop landed on `<body>` at the end of the cycle before wrapping (focus leaving the
  document). That is normal browser behaviour, not a trap, but check it again in the real build with a skip link.
- No skip link, landmarks audit or heading outline here: the prototype is one header plus a hero. These belong in
  the real build's axe run (spec §14 P1).
- Mid-animation contrast was not measured. During the 450ms cross-fade, text sits between two passing palettes.
- The toggle uses system fallback fonts, because Rubik and Frank Ruhl Libre are not bundled. Hebrew metrics and
  contrast at the real weights must be rechecked.
- Real screen readers (VoiceOver on macOS, NVDA) remain a manual check for Yotam or the build phase.
