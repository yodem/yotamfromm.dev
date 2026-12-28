# /content outline

Run: `content-runs/$ARGUMENTS/`. Read `thesis.md`, `evidence.json`, `quote-results.json`, `repos.json` and
`voice/<mode>.md`.

1. **Write `content-runs/<slug>/outline.md`** in the order his voice profile uses. For the philosopher this is:
   question → thesis → roadmap → steps → summary of the whole move (never a "return to the question" ring; Yotam, 2026-10-30).
   - Each section is one **claim**, marked `- [ ]`, with the evidence ids it rests on (`(evidence: avot-5-19)`) or
     the repo refs (`(repo: yodem/academic-writer/README.md)`).
   - A claim with no evidence is marked `(needs source)`.
2. **Show Yotam the claims one by one.** He approves (`- [x]`), edits or cuts each one. Write his edits in his
   words.
3. **Only approved claims go to the draft.** If any claim is still `- [ ]`, `/content draft` stops.

Do not invent a claim about his life, his work or his results. A claim about him needs his own material or an
approved fact.

**A hook is a hook.** An attention-grabbing image in his idea (a game, a meme, a news item) opens the piece in a
sentence or two and does not return: no section, claim or summary is built on it. The argument rests on the
sources (Yotam, 2026-11-10: "אתה חייב לדעת להבחין מה זה קליק בייט כדי למשוך אנשים ומה זה התוכן המרכזי").

**Consider a diagram (developer mode, optional).** When a piece describes a change to a process or an architecture, a
diagram of it can carry what prose cannot: an activity diagram for the business process, or a sequence, component or
before-and-after sketch for the software. Note it in the outline as `(diagram: <kind>)` and ask Yotam. Skip it when
the piece has no flow or components to show (reader feedback on planning-in-claude-code, 2026-11-21).
