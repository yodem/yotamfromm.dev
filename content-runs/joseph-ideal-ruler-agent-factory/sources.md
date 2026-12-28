# Sources: joseph-ideal-ruler-agent-factory

Gathered 2026-12-03. `gather.mjs --only trove,sefaria,repo` wrote `sources.json` (Sefaria 0, Trove 2, repo 0). Both Trove
hits (an Open University Greek philosophy volume p. 92, the Guide for the Perplexed p. 74) are off-topic and dropped. The
web adapter was not run (no Exa key in this session). The primary texts were filled by hand, reusing the philosopher run
`content-runs/vayeshev-philo-joseph-statesman/` (its sources.md, facts-philo.md and evidence.json).

## Philo, the Hebrew translation (quotable word for word)

- **פילון האלכסנדרוני, כתבים, כרך ב (ספר המצוות, חלק ראשון), "על יוסף", ed. סוזן דניאל-נטף, Israel Academy of Sciences and
  Humanities / Mossad Bialik, תשנ"א 1991.** Ref: §§64-79, the two pages Yotam photographed (transcription:
  `../vayeshev-philo-joseph-statesman/philo-speech-he.md`). Why: Desire's demand (§64) and the statesman's speech
  (§§67-79) are the frankness part, and the only part this piece can quote in Hebrew. The photos end mid §79.

## Philo in English (Yonge, 1854-55), for the parts the photos do not cover

- **Philo, De Iosepho, tr. C. D. Yonge**, https://www.earlyjewishwritings.com/text/philo/book23.html (the philosopher run's
  full copy of the page, fetched 2026-12-03, kept in the session scratchpad; a refetch in this run was refused, so new
  passages were copied from that copy). Refs used:
  - §1: the treatise is the life of the statesman. (ios-1)
  - §§2-3: the shepherd's craft corresponds to political business; poets call kings shepherds of the people; shepherding
    is "a sort of prelude to any kind of government". (ios-2-3, ios-3-prelude) **Part 1, training.**
  - §38: a household is a city in small; the future statesman trains on one household. (ios-38) **Part 1.**
  - §40: Joseph refuses Potiphar's wife "by reason of the orderly and temperate disposition implanted in him by nature and
    habit". (ios-40) **Part 2, self-control.**
  - §§54-57: temperance belongs to the statesman, "in affairs of state it is most especially so"; intemperance brings wars
    and seditions. (ios-54-55) **Part 2.**
  - §§58-66: the allegory: Potiphar the eunuch is the multitude, his wife is Desire, physicians vs cooks; Desire's address.
    (ios-58-60, ios-62-63, ios-65-desire) **Part 2 (the crowd's desire) and Part 5 (physicians, not cooks).**
  - §§32-34: the many-coloured coat is the many-coloured constitution; the ship's master who changes course with the wind
    and the physician who varies the cure; one man in peace and another in war; for the common good he takes everyone's
    place, elsewhere lets others serve him. (ios-32-34, ios-34-serve) **Part 3, adaptability.** §34 is also the nearest
    text to Yotam's "servant and ruler" framing (facts-philo.md §3 caveat): his framing, never Philo's words.
  - Joseph's counsel to Pharaoh (Yonge sect. XX; the page prints no Colson numbers here, approx. §§110-116): store
    perhaps a fifth part in local granaries, in the sheaf, for four reasons, one of them to prevent an exact count so the
    people do not lose heart; appoint a prudent overseer. (ios-counsel-store, ios-counsel-uncounted) **Part 4, foresight.**
  - The administration (Yonge sect. XXVII, approx. §§157-162): a fifth collected every year by officers; storehouses opened
    first to cheer the people; sold "keeping a constant eye on the future, and seeing what was impending even more
    clearly than the present". (ios-157-foresight, ios-157-opened) **Part 4.**
  - §§67-79 in English (Yonge sect. XIV), for the end of §79 missing from the photos. (ios-79-en) **Part 5.**
  - End (Yonge sect. XLIV, approx. §§269-270): obeyed "cheerfully and voluntarily, rather than from any compulsion"; the best
    manager "both of scarcity and plenty". (ios-end-persuasion) **Ending.**

Section numbers: the plan's "≈§§157-162" for the famine plan is the administration passage (sect. XXVII); the counsel with
the fifth part and the four reasons comes earlier (sect. XX). Both are cited "approx." because the Yonge page does not print
Colson's numbers there; confirm against the Hebrew volume or the Loeb before the draft prints a section number.

## Bible (Sefaria)

- Genesis 37:3 (כתנת פסים), 39:1 (פוטיפר סריס פרעה שר הטבחים). (gen-37-3, gen-39-1)

## The factory side (developer check: repos.json)

- **Trove "Software Factory — Complete Reference"** (cmwtqlsfo3luy0jqbrki78g8z): p. 53 (one shared knowledge store),
  p. 54 (route tasks by size), p. 57 (reviewer from another family; same-family review "inflated by self-preference"),
  p. 60 (baseline before change; three north-star numbers), p. 69 (merge and deploy gated by the owner; rollback printed,
  never run), p. 111 (Q5 repo knowledge map; Q11 fresh same-family reviewer by default, cross-family for risky paths or
  500+ lines, a 4-week side-by-side decides), p. 112 (Q15 all merges gated; auto-merge classes exist, all disabled),
  p. 115 (his baseline snapshot record: base 0%, review 2026-12-29). Why: each factory twin rests on these, and every claim
  about his own setup must match the book.
- **His repo** (`claude-skills`): drive/SKILL.md (the kind table: a workflow per task type), drive/plan-review.md (two
  zero-context plan reviewers), drive/docs-convention.md (repo vs Trove knowledge), drive/merge-classes.json (all classes
  disabled).
- **Spotify Engineering, "Feedback loops" (part 3)**: a PR that passes CI and is functionally wrong is "the most serious
  error". Why: the flattering reviewer's cost, from outside his own setup.

## Companion pieces (links in the draft)

- Philosopher: `/philosopher/posts/vayeshev-philo-joseph-statesman/` (the plan writes `/philosopher/vayeshev-philo-joseph-statesman`;
  the site's route for a philosopher post is `/philosopher/posts/<slug>/`, web/src/lib/routes.ts:17).
- Developer: `/developer/blog/software-factory-core-components/` (routes.ts:15).
