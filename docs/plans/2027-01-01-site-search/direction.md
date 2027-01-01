chosen: D on 2027-01-01
(picked by the lead's delegate, end-to-end run)

Ticket: yodem/yotamfromm.dev#18. Scope: task. The brand stage was skipped; `DESIGN.md` settles the look.

## Thesis
One word, and each part of the site answers it from its own seat at the desk. The results are three panels side by side:
philosopher, יחד, developer. Nothing else on the site crosses the three parts in one view, so search has a job the menu
does not do.

**Why it earns its place this time**
- What was removed: an icon in the header that opened a small popover with an empty field, a submit button, then a
  results page with filter menus, plus a log of queries (old repo, commit 33095f6, 2026-10-25). It took three steps
  before any result, and it lived for about two days.
- Why it was removed is still not written down. Recorded: "No site search", Yotam, 2026-10-24 (Website Rules p. 23), and a
  rule from the same day that what does not look right after a try is removed (p. 3, same code R-UX-22). Yotam also
  turned down "a square search box" the day before (p. 13). Inference: looks, more than use. His request of 2027-01-01 overrides it.
- What is different: results from the second letter, no submit, no filters, no log, a round field on a page of its own,
  and the word "חיפוש" beside the icon.
- It has something to show. Of 403 words taken from the titles, 241 (60%) give results in two or three parts
  (`src/measure.ts`). "תשובה" gives 16 in philosopher, 11 in יחד and 1 in developer.
- It also settles direction. All developer pieces are English and all others Hebrew, so each panel reads one way. In one
  mixed list (option A) the titles jump from side to side.

## Tokens
Only `DESIGN.md` tokens; no new value. Field: `--raised` ground, `--hair` `--muted` border, `--r-control`, `--sp-8` high
(`--sp-7` + `--sp-2` on a phone), `--step-1` text, `--ring` `--accent` when focused. Panel: `--raised`, `--r-block`,
`--shadow-soft`, under its own `data-mode`. Panel heads: `--band`, `--seat-lamp`, `--seat-night` with the existing
`/media/seats/*.webp`. `<mark>`: `--sel` ground plus a `--rule` `--mark` line below, so colour is not the only sign.
Result title `--head-font` `--step-1`; passage `--font-body` `--step-0`; facts `--step--1` `--muted`.

## Composition
- Head: h1, one line, the field (at most `--measure-wide`), the privacy line. Then the count, then the three panels.
- Order follows the home picture in both languages: philosopher on the right, יחד in the middle, developer on the left.
  A Hebrew reader starts at philosopher, an English reader at developer.
- From 64rem: three equal columns. A part without results keeps its place, shrinks (2fr against 5fr, or 2fr 2fr 8fr when only
  one part answers) and says so. Below 64rem: one column, empty parts hidden, and above it a row of three counts that jump.
- Before typing, each panel shows the topics of that part as buttons. The page is never an empty box.
- 4 results in each panel (3 under 64rem), then "להציג עוד 8".

## References
- https://ital.corejournals.org/index.php/ital/article/view/11581 : 27 students found more items on a site with results in separate boxes by source; 12 were faster there and 6 on the other site. Taken: one panel for each part, few results in each, and a clear way to more.
- https://hdl.handle.net/10161/10848 : Duke, 6 participants; columns were hard to tell apart without larger headings, and what stood at the bottom was missed. Taken: a picture head for each panel, and the row of counts on a phone.
- https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html : results are announced without moving the focus. Taken: one `role="status"` line with the whole phrase.
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ : focus goes in, stays in and comes back. Taken for option B, which stays possible later.
- https://en.wikipedia.org/wiki/Key_Word_in_Context : a concordance shows each word inside its sentence. Taken: the passage is the main thing in a result, not the summary.

Sources: mobbin no (not connected), shadcn no, 21st no, trove yes, web yes. None of the references is a copied screen.

## Screens
| Screen | First block | Blocks in order |
|---|---|---|
| search | search-field | search-field, count, three-parts |
| search-start | search-field | search-field, topics-by-part |
| search-none | search-field | search-field, nothing-found, parts-links |

## Donors
Option B's Ctrl/Cmd+K, which on any other page opens `/search/`. Nothing else.

## Rejected directions
- A, one ranked list with a switch of parts: the plainest build, and a good fallback. Rejected because English and Hebrew rows alternate sides and "תשובה" fills the first screen with one part.
- B, a dialog over any page: rejected for now because it needs the page anyway, and on a phone it covers the whole screen, so it is a page without an address. It can be added later with the same result component.
- C, the field in the opener of each index, the cards become the results: costs no header room, but a reader inside a post has no search, and it shows one part at a time.

## Build

### Routes and files
- `/search/` in `app/(home)` (Hebrew, home scene) and `/developer/search/` in `app/(developer)` (English). Same component.
  `noindex`, not in the sitemap. Add `/search/` to `nav.json` `staticRoutes` only if the sitemap can leave it out.
- The mode switch on both pages: developer's target is its home unless `modes.ts` gets a `search` section. Add it, so the switch
  on a search page keeps the reader on search where both languages have one.
- `app/search-index/[part]` (force-static), from `getPublished()` only: `meta.json` (title, summary, tags, series, mode, type, lang, url,
  date, cover) and `text.json` (stripped body; also strip URLs and code fences' markers). Test: no draft, no hidden item.
- `lib/search/engine.ts`: take `src/engine.ts` of this folder (it imports the repo's `normalize.ts` unchanged). Unit test: 30 to 50
  real queries with the expected first result; start with the ones in `check.mjs` and `measure.ts`.

### Components
| Component | Does |
|---|---|
| `SearchEntry` (server) | the header link; `aria-current="page"` on a search page |
| `SearchField` (client) | `form role="search"`, label, icon, input, clear button; also used in the drawer |
| `SearchPage` (client) | loading, query, address, status line, states |
| `SidePanel` | head with seat picture, name, count; list or topics; "more" |
| `SearchHit` | cover, title, passage, facts; own `lang` and `dir` |
| `PartCounts` | the jump row under 64rem |

### Header
- From 80rem: icon and word, `--r-control`, between the mode switch and the theme button. 64 to 80rem: icon only, named "חיפוש".
  Under 64rem: not in the row; a field is the first thing in the drawer after the close button. Submitting it goes to
  `/search/#q=…`. Opening the drawer does not focus the field, so no keyboard jumps up.
- The word fits at 1280 and up. Between 64 and 80rem there was no room: on the live site the developer header already
  overflows at 1024 and 1100, and the mode switch covers the theme button. The same build fixes it, only in that range: section links `--step--1` with an `--sp-1` gap, mode
  names `--sp-2` padding, panel gap `--sp-2`, name `--step-0`. Measured at 1024, 1152, 1279, 1280, 1440 and 2000: same outer edges, one row 52px high, nothing overlaps.

### States
| State | What shows |
|---|---|
| Before typing, or one letter | panels with topics; a click on a topic searches it |
| Typing | 120 ms after the last key; panels update in place; the focus stays in the field |
| Titles only (text still loading) | results from titles, summaries and tags, and the line that says so |
| Loading | panel heads with still bars; the field works |
| Results | count line, panels |
| Not all words in one text | results with some of the words, and the line that says so |
| Nothing | title, a suggestion when one letter is off, help, links to the three parts |
| Failed | title, help, "לנסות שוב"; the typed words stay. If only the text file failed: keep title results and offer the retry |
| No script | the lead, one sentence that search needs JavaScript, links to the indexes and tags |

### Labels (add to both message files, namespace `search`)
| Key | Hebrew | English |
|---|---|---|
| entry, title | חיפוש | Search |
| lead | בכל מה שכתבתי, בעברית ובאנגלית. אפשר עם ניקוד או בלי. | Everything I wrote, in English and in Hebrew. |
| field (label) | חיפוש באתר | Search the site |
| hint (placeholder) | מילה, שם או פסוק | A word, a tool or a name |
| clear | ניקוי החיפוש | Clear the search |
| privacy | החיפוש רץ בדפדפן שלכם. המילים לא נשלחות לשום מקום. | The search runs in your browser. Your words are not sent anywhere. |
| topics | נושאים שכתבתי עליהם | Topics I wrote about |
| results (hidden h2) | תוצאות החיפוש | Search results |
| found | נמצאה תוצאה אחת / נמצאו {n} תוצאות | 1 result found / {n} results found |
| count (panel) | תוצאה אחת / {n} תוצאות | 1 result / {n} results |
| places | פעם אחת בטקסט / {n} פעמים בטקסט | once in the text / {n} times in the text |
| more | להציג עוד אחת / להציג עוד {n} | Show 1 more / Show {n} more |
| noneHere | אין תוצאות כאן. | No results here. |
| nothing | לא מצאתי ״{q}״ | Nothing found for “{q}” |
| nothingHelp | אפשר לנסות מילה אחת, או מילה קרובה. החלק של Developer כתוב באנגלית, ושם כדאי לחפש באנגלית. | Try one word, or a close one. The other two parts of the site are in Hebrew, so search there in Hebrew. |
| mean | אולי התכוונתם ל: | Did you mean: |
| relaxed | אין טקסט עם כל המילים יחד. אלה תוצאות עם חלק מהן. | No text has all of these words. These results have some of them. |
| loading | טוען את הטקסטים… | Loading the texts… |
| partial | בינתיים רק לפי כותרות ותקצירים. הטקסט המלא עוד נטען. | Titles and summaries only for now. The full text is still loading. |
| failed | החיפוש לא נטען | The search did not load |
| failedHelp | אולי החיבור נפל. אפשר לנסות שוב, או להיכנס לאחד מחלקי האתר. | The connection may have dropped. Try again, or go to one of the parts of the site. |
| retry | לנסות שוב | Try again |
| parts (jump row) | חלק האתר | Part of the site |
| noScript | החיפוש צריך JavaScript. אפשר להגיע לכל הפוסטים דרך חלקי האתר. | Search needs JavaScript. Every post can be reached from the parts of the site. |

Mode names and type names come from the keys that exist (`modes`, `content.type`).

### ARIA and keys
- `form role="search"` with a name; a real `label`; `type="text"`, `enterkeyhint="search"`, `dir="auto"` once something is typed.
  No combobox and no arrow keys: results are links in lists, under an `h2` for each panel and an `h3` for each title.
- One `role="status"` line, always in the page; it carries the count or "nothing found". The failure note is `role="alert"`.
- `lang` and `dir` on each result from its item. The passage takes the direction of most of its letters, because Hebrew posts quote English and
  `dir="auto"` only looks at the first letter. The typed words stand in `<bdi>`.
- Ctrl/Cmd+K, by `event.code === "KeyK"`: the field on a search page, a link to `/search/` elsewhere. No bare `/`.

### Focus
Arrival without words: the field, only with a fine pointer. Arrival with words: nothing moves. Enter: the hidden results heading, which also
closes a phone's keyboard; Tab then reaches the first result. Clear: the field. "More": the first new result. A count: its panel. A topic: the results heading.

### Address and privacy
The words live in `history.state`, not in the address, so a reload and Back bring them again. A link may still arrive with
`#q=…` (the phone menu, an old shared address): the page reads it and clears the address at once. GA4 is off on search
pages; Vercel's `beforeSend` and the GA page location drop any fragment. Nothing is logged. The cost: the address bar
shows no search to copy. (Changed 2027-01-01 after review; before, the words stayed after `#q=`.) Check the network
panel on the preview: the privacy line is true only if no request carries a word.

### Motion
None for results: they change on every key. The stagger of lists is off here. The header link joins the header's view transition. Hover `--dur-hover`.

### Speed
Indexing all 102 texts took about 300 ms on an M3 when the machine was free, in one block. Build it in slices of a few pieces with a pause between, or in a Worker, from the first
version; a phone is several times slower. This is stricter than the research, which waits for a phone to show a problem. Each query word meets the site's vocabulary once (`forms()` in the engine), not once for each piece.
Load `meta` with the page and `text` straight after it: whoever opens this page means to search.

### Docs
`DESIGN.md` and `web/DESIGN.md` (the header line that says there is no search), `docs/interface-v3.md` line 44, the privacy page, an ADR. Website Rules p. 10 and p. 23 (R-UX-22, R-SS-14) say "none"; change them after launch.

### Later, each on evidence
1. The field on the 404 page and under long indexes, where a reader is stuck.
2. Opening a piece at the found passage (`#:~:text=`).
3. Option B's dialog.
4. Pairs of words across languages (תשובה and repentance), so a Hebrew word also finds the English part.
5. Filters by type or series. Lemmas. Embeddings.
