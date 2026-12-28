# Marshal site layers: crosswalk for the next software-factory posts (added 2026-11-27)

Where the full copies live: private notes. Ticket: YOT-241.

Yotam asked to reference this site in the next posts. Status: nothing in a draft has been changed; this file is the brief each deep-dive post reads.


Source: https://thesoftwarefactory.site/ , repo https://github.com/marshal-org/the-software-factory , read at commit c110b3d (2026-11-22), read 2026-11-27.
Author: Ofir Makmal, founder of Marshal (https://marshal.codes) and Runlease. Licence: code MIT, written content CC BY 4.0 (README): any quoted or adapted text names Ofir Makmal and the site.
Vendor note: the site is vendor-adjacent (Marshal sells an agent dev platform; factorymeter is Marshal's tool). The manifesto lists "a vendor's answer to a process question. That includes the people who started this site" among the things it refuses. Treat it as one voice among many, never the spine of a post.

## 1. The layers

| # | Layer | What it is | Where |
|---|---|---|---|
| 1 | Thesis | "You do not install a software factory. You tune one." A factory is your delivery line (SDLC); tools are parts of it. | home, what-is-a-software-factory |
| 2 | Beliefs and refusals | Seven beliefs (code got cheap, delivery did not; tuning has no end date; the constraint travels from machines to people to the organisation; trust is engineered, never requested; lights out means nobody stands in the line) and six refusals (end-dated transformations, token/LOC dashboards, agents for everyone before knowing where work waits, reading every PR forever, quiet autonomy with a developer's credentials, any product sold as "a factory"). | manifesto |
| 3 | Stage map | Six stages 0-5: By hand, Agents on laptops, Parallel agents, Agents verify, Merge on evidence, Lights out. Each has what it looks like, the constraint that shows up, what usually relieves it, and linked plays. Order is "typical, not fixed". Inspired by Dan Shapiro's five levels. | journey |
| 4 | Playbook | Ten plays in three acts (See the line; Let the agents work; Step out of the line). Fixed template: The scene, The play, Smells, First move, In Lights Out. | playbook/* |
| 5 | Story | One field account in six constraint moves: developers, code review, what reached QA, QA itself, DevOps (elastic CI on Actions Runner Controller and spot instances), product. Lesson: "if I did it again, I would walk the whole line before starting and tell each team in advance: you are next". | stories/ |
| 6 | Simulator model | Lights Out: 7 stations (Spec, Code, CI, Verify, Review, Merge, Release), 5 human lamps (approving agent actions, answering agents' questions, testing by hand on shared staging, reviewing every PR, signing off every release), 25 optimization cards. Each card has a station, a kind (cap raises capacity / quality cuts rework / enabler unlocks or protects), a cost in $k for ten engineers, and `need` prerequisites. Capacity is a product of multipliers; the constraint is the station with the lowest capacity relative to load, with rework inflating load. Five hazards (leaked secret, CISO audit, agent migration on shared staging, bad deploy, token bill). "Early spend" = money put into capacity at a station that was not the constraint when bought; grade S/A/B/C. All numbers are the author's estimates and open to pull requests. | public/lights-out/model.js, ui.js |
| 7 | Measurement bridge | factorymeter reads GitHub history, follows each change through the same seven stations, splits agent from human work, names the station holding the line, and links to Lights Out with measured numbers in the URL hash (not sent to any server). | home, lights-out |
| 8 | Design | Light industrial palette (bg #f1f2ec, ink #18201d, accent #b86e00), Big Shoulders Display + IBM Plex Sans/Mono, uppercase display headings, a seven-bay pixel-art line. The journey page darkens stage by stage until the lights are out; the simulator dims per lamp and flips to dark when the last lamp goes. | Base.astro, journey.astro, lights-out |
| 9 | Governance | Every page is a file; a pull request is the way to disagree; "Open for argument" badge; CONTRIBUTING sets the play template and style (plain language, numbers, no vendor pitches, name more than one tool). | CONTRIBUTING.md |
| 10 | Privacy | Cookieless first-party analytics; Google Analytics only after consent; honours DNT/GPC; "My factory" numbers never leave the browser. | privacy, analytics.js, consent.js |

## 2. The ten plays in one line each (all quotable under CC BY 4.0, with attribution)

1. Find the constraint. Fix it. Look again. First move: put one number on each station (items waiting, how long).
2. Set a baseline. Keep measuring. First move: three business numbers, dated; every PR references a ticket; put them where they update themselves.
3. One owner for the whole line. First move: name the owner; tell the next team "you are next".
4. Give every agent its own environment. First move: time a from-scratch bring-up of the whole product.
5. Agents prove their own work. First move: one line in agent instructions: do not report done until you ran the feature end to end and attached what you saw.
6. Decide up front, in batches. First move: ask the agent to list every decision it would make silently, with a recommendation.
7. Take people out of the synchronous loop. First move: for a day, log every question an agent asks; mark which were already answered somewhere ("more than nine in ten" in the source case).
8. Trust is earned with evidence. First move: re-read the last fifty review comments; how many would a second model have caught, how many mattered.
9. Guardrails before autonomy. First move: ask the security lead what they would need to see before auto-approve; that list is the project.
10. Keep the line fed. First move: ready tickets divided by shipped per day; under a week means specification is the next constraint.

## 3. Crosswalk to the Factory Builder (20 components) and the upcoming posts

The three overview posts (foundations, core-components, beyond-the-core) are already live. The next posts are the deep dives in content-runs/software-factory-series-plan.md.

| Marshal element | Factory Builder component(s) | Post it can inform |
|---|---|---|
| Play 10 Keep the line fed; cards ready, triage, autospec | 1 Intake, 2 Triage & prioritisation, 3 Spec & requirements | planning (3) |
| Play 6 Decide up front; card briefs | 4 Planning & decision surface | planning (3) |
| Play 4 Environment per agent; cards remote, envs | 7 Execution environment | building (4) |
| Cards agents, orch, sandbox; play 7 | 6 Workflow orchestration, 8 Agent topology & model routing, 9 Implementation loop | building (4) |
| Play 5 Agents prove their work; cards e2e, data, regress | 10 Verification & testing | testing (6) |
| Play 8 Trust is earned with evidence; cards aireview, confidence, queue | 11 Code review, 12 PR & merge gates | review (5) |
| Cards cd, rollout, runbooks | 13 Deploy & release, 14 Post-deploy monitoring | ship-and-watch (7), waits for his own built parts |
| Play 2 Set a baseline; signals panel (shipped per day, lead time, open PRs, CI wait, rework, idle, risk) | 15 Run records & observability, 18 Metrics & economics | feedback-loop (8) |
| Story step 6 (product); play 10 | 16 Learning loop | feedback-loop (8) |
| Play 9 Guardrails before autonomy; cards sandbox, spend caps; hazards | 17 Security & governance | foundations-layer (9) |
| Play 3 One owner; play 7; the five lamps | 19 Human roles & interface | foundations-layer (9) |
| Journey stages 0-5 | the artifact's autonomy levels | foundations-layer (9) |
| (nothing) | 5 Context & knowledge layer, 20 Model upgrades & factory evals | the site has no play for either: a gap in the source, say so |
| CI cards (cache, flake, runners), station CI | (no matching component; closest 7 and 12) | the site treats CI capacity as a first-class station; the Factory Builder does not |

## 4. Contrasting voices from the existing 121-source library (so Marshal is never the spine)

- Tune, never install: against the vendor-sold factories (Factory AI, Opsera, Overcut, Sonar pages) and the DoD "software factory" meaning (older, platform-first).
- The constraint moves: with the Augment post already cited in the opener, and Ideatives ("review time up 441%").
- Environment per agent: with Ramp (sandboxed full-context agent) and Stripe Minions (deterministic rails, "the walls matter more than the model").
- Decide up front: with Sochnei HaBina episode 34 and Sahar Carmel's talk (named and linked per his rule).
- Trust is earned with evidence: with Macroscope's review benchmark, the "Who Verifies the Builder?" paper, and METR's note that judgment work lags.
- Guardrails: with GEICO's agentic SDLC, NIST SP 800-204C, Uber's agent identity post.
- Baseline and metrics: with DORA's 2025 AI research (DX) and the 2015 scorecard paper.
- Shapiro's five levels (added to the notebook): the origin of the site's numbered stages; use it as a primary source for the autonomy-levels post.

## 5. What the Factory Builder artifact could borrow (proposal only; the artifact is not touched)

1. A fixed play template per component: scene, play, smells, first move, effect on the line. The "smells" and "first move" lines are the missing practical layer.
2. Card metadata `kind` (capacity / quality / enabler) and `need` prerequisites: maps to his `sequence` and `conflicts`.
3. A per-component "first measurement": one number to write down before building anything.
4. A stage map with the constraint that shows up at each level.
5. A measured-input handoff: a link that opens the tool with the user's numbers in the URL hash (never sent to a server).
6. Visual progression: the page gets darker as autonomy rises.
7. Open for argument: a visible way to disagree.

## 6. Rules for using it in a post

- Name and link Ofir Makmal and the site; quote exactly and mark paraphrase (CC BY 4.0).
- Present Lights Out and factorymeter as the source's work, never as tools he ran (R-DW-14).
- Say plainly that the simulator numbers are the author's estimates.
- Link only the live site, never unpublished items of his own.
- Place each Marshal point beside two to four other sources that agree or disagree.
