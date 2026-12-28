# The weekly run record in Trove (G24)

After each weekly run, `trove-record.mjs` writes one dated entry to Yotam's **personal** Trove: the
"Projects · yotam-site · AI content runs" chapter of the project book `cmvmoa9kw01ru0jkg57klwj5l`. The entry holds
the topic, the source refs (from `content-runs/<slug>/sources.json`), the thesis (his, verbatim, or the model's
proposal marked as such), the outcome, the link and the tokens. `/content ideate` and `/content sources` read these
entries back next time.

```sh
# from the repo root
node web/scripts/content/weekly/trove-record.mjs <slug> --run 12 --mode developer --stage 1 \
  --outcome awaiting-approval --link https://<site>/admin/ai/runs/12/ [--dry-run]
```

- `--dry-run` prints the entry and writes nothing.
- The first record creates the chapter (appended at the end of the book). Later records go into that chapter page in
  place (`trove items put <book>:<page>`), one entry per run and outcome (a marker comment stops duplicates).
- Every call uses `--no-session`. Only that one book can be written, only while the CLI is signed in to the personal
  account (`emailKind: personal`): a Sefaria-profile sign-in is skipped, never written.
- A failed record never fails the run: Trove is a record, not a gate. `TROVE_RECORD=off` turns it off.

## Setup on the dev server (Yotam's step)

The dev server's `trove` CLI must be signed in to Yotam's personal account, as the user the weekly job runs as:

```sh
! trove login --device        # opens a link to approve in his browser; the agent never handles the token
trove --no-session --json auth whoami   # check: "emailKind": "personal"
```

Until then the record is skipped with `signed-out` on stderr, and the run goes on.

## Wiring (requested, not in this folder's owner's files)

`weekly.mjs` calls this after each mode's outcome that has a run id, with the run's slug, mode, stage and final
status, and the admin link `${SITE_URL}/admin/ai/runs/<id>/` (or the preview link for a draft).
