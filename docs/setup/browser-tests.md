# Browser tests
Playwright, in `web/tests/e2e/`. Two servers: `bare` (no environment) and `stub` (scratch content, stand-ins). No key needed.
## In CI and locally
- Every pull request: job `e2e` in `ci.yml` runs the short set (`E2E_SHORT=1`) on the pull request's head commit, at most 12 minutes. Traces and screenshots are uploaded only after a failure.
- By hand: `gh workflow run ci` runs the job `full browser set`.
- Locally: `cd web && npm run build && E2E_SHORT=1 npx playwright test`.

## The short set
On 2026-12-24, at 3ea35fc:

| Project | Tests | From the content | Fixed | What |
|---|---|---|---|---|
| bare | 426 | 387 | 39 | smoke (one per public route), redirects, no JavaScript, phone menu, English reading page (10 of them made only while their page is published), Hebrew reading layout, developer pages on a phone |
| phone | 49 | 40 | 9 | home and the page matrix at 375px |
| desktop | 49 | 40 | 9 | home and the page matrix at 1280px |
| stub | 6 | 0 | 6 | saving a draft, the publish button, publish and unpublish as a reader sees it |

`check-short-set.mjs` fails the job when fewer passed than wanted, on a skip that is neither listed nor due to the content, or with no report. The number from the content follows each run's content (`from-content.ts`). The fixed minimum is in `short-set.json`; raise it when you add a test to the set.

## Time limit
No time on GitHub's runner has been measured yet; the first pull request shows it. If 12 minutes are not enough, the job is stopped and is red. Then read where the time went and split `e2e` into parallel jobs by project, each with its own check. Raising the limit or leaving tests out needs Yotam's yes.

## First full run
2026-12-24, `main` at 3ea35fc, local (not CI): 12 cores, load about 20, 4 workers, 11.4 minutes.
| Project | Exist | Ran | Red | Skipped or not run |
|---|---|---|---|---|
| bare | 978 | 977 | 6 | 1 |
| phone | 49 | 49 | 0 | 0 |
| desktop | 49 | 49 | 0 | 0 |
| stub | 91 | 89 | 6 | 2 |

## Red in that run, repaired
| Test | Cause | Repair |
|---|---|---|
| `admin.spec`: the same slug again is refused | site fault: a new item with a taken slug said "someone changed the site" | site: `api/admin/items` answers "already exists" |
| `reading-wide.spec`: three columns at 1440, 1920, 2560 | test: the newest article has no footnotes | takes a piece with chapters and footnotes |
| `r14-drawer.spec`: 360px on `/` (red once) | test: could tap before the menu's script ran | waits for the script |
| `publish.spec`: edit, unpublish, republish (red once) | test: 30s is short on a loaded machine | `test.slow()` |
| `developer.spec`: items fit a 375px phone, light and dark | test: the content grew past 90s | 240s |

## Red or skipped, not repaired (outside the short set)
- `admin-cms-list.spec`: sorting after filtering to drafts. There is no draft philosopher post, so no table. A reader notices nothing.
- `sefaria.spec`: axe on a post with comments. A voice-control user cannot press a comment's reply button by its visible text.
- `admin.spec`: every admin section (red once, timeout under load). A reader notices nothing.
- `r10-admin-dashboard.spec`: every admin route (red once, timeout under load). A reader notices nothing.
- Skipped by design: `shell.spec` hover on a phone; `r10-admin-how.spec` dry-run rows (needs `E1_DRY_RUN=1`).
