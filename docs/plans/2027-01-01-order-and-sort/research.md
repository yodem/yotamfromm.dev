# Research: creation-date order and reader sorting (#17)

2027-01-01. Research only. "Inference" marks my judgement, not a source.

## What the code does now

- `web/src/lib/schema.ts` has `publishedAt` and `updatedAt`; there is no creation date.
- `lib/items.ts` and `components/ui/ItemGridSections.ts` sort by `publishedAt`. Project cards show `updatedAt` first.
- Index pages use `ItemGrid`: every card is in the server HTML; cards past 12 fold only when script runs
  (`MoreItems.tsx`, `more-items.css`).
- Views: `item_view_totals` (all time) and `item_view_daily` (per day, kept 400 days, filled only since it was wired,
  `lib/analytics/views-daily.ts`). `GET /api/views/` returns totals only, at most 50 keys.
- Public totals on 2027-01-01 (that endpoint, first 50 per mode): developer median 3, maximum 267; together median 0,
  19 of 37 at zero; philosopher median 3, maximum 41.

## 1. Which orders help

Recommended set of three (inference):

1. **Newest** (by creation date), the default.
2. **Oldest**: a writing archive is also read as a development; series parts then read 1, 2, 3.
3. **Most read**, over a recent window.

Noise at 30 to 40 items per section (inference): title A to Z, reading length, comment count, "recently updated"
(a typo fix moves a piece to the top), a separate "trending". Topic and series are filters, not orders.
Series pages keep series order; home pages keep newest and get no control.

## 2. "Most read" without favouring old pieces

All-time totals grow with age. Known remedies: count only a recent window, divide by age, or decay with a half-life
(https://solmaz.io/popularity-ranking ; a rolling-window implementation:
https://www.drupal.org/project/statistics_rolling).

Recommendation: **views in the last 90 days** from `item_view_daily`, labelled with the window
("הנקראים ביותר, 90 ימים"). It is a sum in SQL and a reader can understand it. Views per day of age would put a
one-day-old post with five views on top (inference). Needs a new read endpoint (per mode, cached a few minutes).
Ties: creation date, then series order.

## 3. The control

- NN/g: radio buttons usually beat a dropdown for fewer than 5 options, because all choices show and one action picks
  (https://www.nngroup.com/articles/dropdown-list/).
- A native `select` hides two of three choices. Links with a query parameter do nothing on a static page without a
  separate route per order.
- Recommendation: a `fieldset` with a legend ("מיון") holding **native radio inputs styled as one segmented row**.
  Native radios give the keyboard behaviour of the ARIA radio group pattern: Tab enters at the checked one, arrows
  move and check (https://www.w3.org/WAI/ARIA/apg/patterns/radio/).
- Reordering in place is a change of content, not of context, so applying on selection is acceptable under WCAG 3.2.2
  (https://www.w3.org/WAI/WCAG22/Understanding/on-input.html). Do not navigate or move focus on change.
- Announce the new order with `role="status"` (https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Reorder the DOM, not with CSS `order`, so focus order matches what is seen
  (https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).
- Phones: one wrapping row, 44 px targets (Yotam's Website Rules, p. 13). RTL: logical properties; the first option
  sits on the right. Test arrow direction in both languages.
- Labels via `he.json` and `en.json` keys.

## 4. The URL

Yes, put a non-default order in the URL: `?sort=oldest`, `?sort=read`; nothing for the default. It can be shared and
survives Back from an item (inference).

- Read it in an effect after load. `useSearchParams` on a prerendered route makes the tree up to the nearest
  Suspense boundary render only in the browser (https://nextjs.org/docs/app/api-reference/functions/use-search-params),
  which would take the cards out of the static HTML.
- Write it with `history.replaceState`, so choosing an order adds no history entries (inference).
- Keep the canonical link on the clean URL, in the static HTML
  (https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## 5. Missing or small counts

- The server HTML is always newest first. Without script, hide the control; the whole list still shows
  ("Every item can be reached without a script", Yotam's Website Rules, p. 11).
- Offer "Most read" only after the counts load and the section clears a floor, for example at least 5 items with at
  least 5 views each in the window (numbers are a starting guess; set them in one constant). Otherwise render only
  Newest and Oldest. No disabled button and no error text.
- `?sort=read` that cannot be honoured falls back to newest and drops the parameter.
- Do not reorder late under a reader who chose nothing. Reorder only on a click or an explicit URL.
- Do not print the ranking numbers beyond the existing view label; it already hides zero (`ViewCount.tsx`).

## 6. Traps for the plan

- **Folding:** `MoreItems` writes `data-shown` on `li` nodes and CSS hides by position. Moved nodes keep the
  attribute, so a sort must reset the fold to the first 12 (or React must own the folded state).
- Filters and sorting act on the whole set, not only visible cards (Yotam's Website Rules, p. 11).
- The first card loads its cover eagerly (`priority`); check images after reordering.
- The date on the card should be the date the order uses, including project cards that now show `updatedAt`.
- Imported items that share one date need the tie-break until real creation dates are filled in. `createdAt` must be
  set once; the admin editor and publish must not rewrite it (the ticket asks for this).

## Not found

- No NN/g or Baymard page on sort controls for article lists, or on the default order of a writing archive.
- No source for the floor numbers or the 90-day length.
- The ARIA radio pattern page says nothing about RTL; native arrow direction in RTL was not checked.
- Where true creation dates come from for imported items was not researched.
- Whether the owner's own visits are excluded from view counts was not checked.

## Open questions

1. Is "Oldest" wanted, or only Newest and Most read?
2. Should tag, category and label pages get the control too?
3. Show the creation date on cards, or the publication date while ordering by creation?
