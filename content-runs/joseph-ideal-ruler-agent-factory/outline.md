# Outline: המושל האידיאלי של פילון ומנהל הסוכנים (Hebrew, together post)

Pending Yotam's approval, claim by claim (plan step 7). Tick `- [x]`, edit in your words, or cut.
A claim marked `(needs source)` that is not sourced before drafting is left out of the draft.
A claim marked `(reading)` is an interpretive link between the two desks: it is the lead's proposal, and it goes into the
draft only if Yotam ticks it as his reading.

Order (together voice, philosopher moves): question → thesis → roadmap → the five parts → the whole move, stated once.
No ring back to the opening question, no "סיכום" heading or "ארצה לסכם" opener (his revision of factory-of-the-soul,
2026-11-26).
Page limits (web/scripts/content/prose-shape.mjs:11): at most 4 headings, at most 5 list items, no `>` block quotes, no em
dashes in our prose. So the five parts run as prose under three headings, plus one heading for the ending; no lists.
Quotes: only the Hebrew translation (§§64-79) is quoted in the body, in ״…״ with the section number. Passages that exist
only in English (Yonge) go into the body as short Hebrew paraphrase without quote marks, with a footnote that gives the
English wording exactly as on the page and the URL (voice/together.md, "Sources and quotes"). Every source's first
citation carries a footnote; repeated citations are "(שם)". No separate sources section.
Spelling: 2017 full spelling; no filler (the prose-shape banned list); "servant and ruler" is Yotam's framing, never set
as Philo's words.
Quotes checked: `quote-results.json`, 26 of 26 match (Hebrew from the photographed translation, English from Yonge).
Factory claims: `repos.json` (the Trove reference book and his claude-skills repo).

## 1. Opening (no heading)
- [x] The question, plainly: what can a Jewish philosopher from Alexandria, writing about Joseph two thousand years ago,
  teach someone who manages a team of coding agents today? Philo wrote "על יוסף" as the life of the statesman, the
  third in a series after Abraham, Isaac and Jacob. (evidence: ios-1; Philo's one-line introduction: needs source, the
  same gap as in the philosopher run, the דעת entry or the Hebrew volume's introduction)
- [x] The approved thesis, verbatim, as the thesis sentence of the opening paragraph. (thesis.md)
- [x] Roadmap in one sentence: five parts of Philo's ideal ruler, each with its section in "על יוסף" and its twin in the
  factory: training, self-control, adaptability, foresight, frankness. (structure only)
- [x] Links: the philosopher post on Joseph as Philo's supreme statesman (for the speech in full and the other, critical
  Joseph of the allegorical commentary) and the developer article on the core of a software factory (for the factory
  side in detail). (sources.md, "Companion pieces")

## 2. ## הכשרה ושליטה עצמית (heading 1)
- [x] Part 1, training (Philo): Joseph starts as a shepherd at seventeen; Philo says the shepherd's craft corresponds to
  political business, that poets call kings shepherds of the people, and that shepherding is a prelude to any government.
  Then Potiphar's house: one who will run a state trains first on a household, "a city on a small scale". Paraphrase with
  footnotes. (evidence: ios-2-3, ios-3-prelude, ios-38)
- [x] Part 1, the factory twin: an agent, like Philo's ruler, has to be trained before it is given the state. In a factory
  that means grounding: every agent reads the same knowledge before it plans or builds. The research recommends one
  shared knowledge store that reaches planning, building and review the same way; in Yotam's setup each repo keeps a
  short AGENTS.md map and its own docs, and knowledge that spans repos lives in Trove. (repo: trove p.53, trove p.111 Q5,
  claude-skills/drive/docs-convention.md)
- [x] (reading) The order of Philo's training, flock, then household, then state, matches the order of the knowledge:
  first what one repo needs, then what the whole company shares. (evidence: ios-2-3, ios-38; repo:
  claude-skills/drive/docs-convention.md)
- [x] Part 2, self-control (Philo): Joseph refuses Potiphar's wife "by nature and habit"; Philo then says temperance belongs
  to the statesman, in affairs of state most of all, and that intemperance brings wars and seditions. (evidence: ios-40,
  ios-54-55)
- [x] Part 2, the allegory that makes it political: Potiphar, the eunuch, is the multitude; his wife is Desire, which the
  multitude courts. Desire demands of the statesman, in the Hebrew translation: ״שְכַח כל מידותיך, אורחות חייך, הדיבורים
  והמעשים שבהם התחנכת, ציית לי, שרֵת אותי, עשה כל אשר להנאתי!״ (§64). (evidence: gen-39-1, ios-58-60, ios-65-desire)
- [x] Part 2, the factory twin: the crowd's desire in a factory is the wish for speed: merge now, skip the check. Gates
  against it: in Yotam's setup every merge waits for his go-ahead; classes of low-risk change that could merge on their
  own (docs only, tests only, small code) are defined and all switched off; a release gate needs a passing verify and a
  healthy site; on trouble the rollback command is printed, never run. (repo: trove p.112 Q15,
  claude-skills/drive/merge-classes.json, trove p.69) Note: "the wish for speed" as the crowd's desire is Yotam's
  framing from his brief, not Philo's.

## 3. ## גמישות וראיית הנולד (heading 2)
- [x] Part 3, adaptability (Philo): the coat of many colours (כתנת פסים) is the constitution, which is many-coloured; the
  statesman changes course like a ship's master with the wind and varies his cure like a physician with the disease, one
  man in peace and another in war. Paraphrase, footnote with Yonge's words. (evidence: gen-37-3, ios-32-34)
- [x] Part 3, the factory twin: one workflow for every task wastes time on small tasks and under-checks big ones, so the
  line starts by classifying the task and gives each kind its own path. In Yotam's /drive the kind sets the planning and
  the proof: a one-sentence edit needs one command, a bug fix needs a test that fails before the fix, a new system needs a
  full plan and a live run. (repo: trove p.54, claude-skills/drive/SKILL.md)
- [x] (reading) §34 is the nearest text to Yotam's framing of the manager as servant and ruler: where there is danger the
  statesman takes everyone's place and does the work himself; where it is only labour he lets others serve him. In a
  factory: the risky step is yours, the labour is the agents'. Stated as Yotam's framing, with §34 paraphrased in the
  footnote. (evidence: ios-34-serve)
- [x] Part 4, foresight (Philo): Joseph's counsel to Pharaoh: in the years of plenty store perhaps a fifth of the crop in
  local granaries, in the sheaf; appoint a prudent overseer. In office he collects the fifth every year through his
  officers, opens the storehouses first to give the people hope, and sells "keeping a constant eye on the future". Cite
  "approx." section numbers until checked. (evidence: ios-counsel-store, ios-157-opened, ios-157-foresight)
- [x] Part 4, the factory twin: foresight in a factory is a baseline taken before anything changes, so every later change
  is judged against it; the research's three numbers are minutes per merged pull request, the revert rate after two weeks
  and dollars per merged pull request. In Yotam's setup the baseline is a decision record (replay four weeks of history),
  not computed yet; say so. (repo: trove p.60, trove p.115)
- [x] (reading) A difference worth keeping, not smoothing over: one of Joseph's four reasons to store the grain in the sheaf
  is to prevent an exact count, so the people do not lose heart. Philo's ruler measures for himself and is careful what he
  shows the crowd; the factory's baseline is the manager's own count. Include only if Yotam wants the tension in the piece.
  (evidence: ios-counsel-uncounted)

## 4. ## גילוי לב (heading 3)
- [x] Part 5, frankness (Philo, quoted in Hebrew): the statesman's answer to Desire: ״לא למדתי להחניף לעם, ולעולם לא אשקוד
  על כך״ (§67), and in council and assembly ״אעלה את ההצעות שתהיינה לטובת הציבור, אף אם לא להנאתו״ and ״אשאיר לאחרים את
  דברי החונף״, ending in ״גילוי־לב מפוכח״ (§73). (evidence: ios-67-b, ios-73)
- [x] Part 5, the physician: in Philo, flattery belongs to the cooks, who serve what pleases; laws, judges and counsellors
  who do not flatter are the physicians (§§62-63). The statesman is no worse than a physician, who cuts and burns even his
  own master to save him (§§75-76). (evidence: ios-62-63, ios-75, ios-76)
- [x] Part 5, the factory twin: a reviewer that flatters is the factory's cook. The costly failure is a pull request that
  passes every check and is still wrong; Spotify calls it the most serious error. Yotam's plan review sends two reviewers
  with no context from the conversation, one checking the plan against the code and one looking for what is missing, each
  answering every item with a finding or "clear, because". (repo: Spotify URL, claude-skills/drive/plan-review.md)
- [x] Part 5, stated honestly: the research says a reviewer from the same model family as the builder is inflated by
  self-preference, and recommends another family. Yotam's default today is a same-family reviewer in a fresh context, with
  a reviewer from another family for security paths or changes of 500 lines or more, and a four-week side-by-side to
  decide. The piece says this is open, not settled. (repo: trove p.57, trove p.111 Q11)
- [x] The cost Philo names: the people cannot bear such a statesman and arrests the one who wishes it well (§79, Joseph's
  prison). One sentence only; the full speech is in the philosopher post. (evidence: ios-79-he; end of §79 from ios-79-en,
  paraphrased)

## 5. ## המדינה האידיאלית והמפעל האידיאלי (heading 4)
- [x] The whole move, once, without returning to the opening question: we are managers of our agents. Philo's ruler is
  trained before he rules, holds back from the crowd's desire, changes course with the case, stores before the famine and
  speaks the truth. When every agent and the whole system do well, the ideal state and the ideal factory are one thing.
  (thesis.md)
- [x] Philo's last word on Joseph as the measure: his subjects obeyed him "cheerfully and voluntarily, rather than from any
  compulsion", and he managed both scarcity and plenty. Paraphrase with footnote. (evidence: ios-end-persuasion)

## For the draft step (not claims)
- Footnotes: Yonge's English exactly as on the page for each paraphrase; the Hebrew volume's full reference on its first
  quote (translator of "על יוסף" still to be read off the title page, as in the philosopher run).
- The translation is partly pointed (שְכַח, שרֵת, עלַי): keep its niqqud in the quotes.
- Section numbers for the counsel and the administration stay "approx." unless checked against the Hebrew volume or the
  Loeb.
- No diagram planned (a together post, no process change to show). Say if you want one (R-DW-17 allows it).

## Approval
- Approved by Yotam in chat, 2026-12-03 ("approve and just pick whatever you think"). Calls made for him: see the plan, Step 7.
