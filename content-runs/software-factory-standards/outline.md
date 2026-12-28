# Outline: software-factory-standards (English, developer article)
Revision 4 (2026-12-17): C7c added, 'Twenty standards to open' (table of 20 artifact links, tags only in the URLs; a table because the
prose gate caps English list items at 12); Trove book link added in C2; five examples in C7b point to their artifact standard.
Revision 3 (2026-12-17): Sahar section cut to one paragraph inside C2; the public artifact now has the standards layer (opening
says so); five more standards examples added as C7b; target 1,700 to 2,200 words.
Revision 2 (2026-12-17), after Yotam's feedback (thesis.md, "Raw ... his feedback"): way shorter (target 900 to
1,300 words), open with the artifact and its standards layer, emphasize that the standards come from the team, cut
the meeting retelling to one note, and add the principle of starting small and iterating.
Approval: NOT given claim by claim. The order follows his feedback. Still needing his yes: the English thesis
(thesis.md), the proposed thesis addition (team-owned, start small), the bug checklist in C4 (written for the page,
not his), and the iteration diagram in C8 (captioned as the plan, not something running yet).
(diagram: the iteration loop: small task, compare the agent's output with a person's answer, add or change one
standard per gap; replaces the line-first vs standards-first diagram of revision 1)

- [x] C1. Opening: the artifact covers every component and I am adding a standards layer (his words; link only the
  public artifact, which does not yet have the layer). Thesis verbatim. (repo: thesis.md raw feedback)
- [x] C2. The standards come from the team: components are generic, standards are very personal to each team; the
  artifact gives a starting shape and the team fills it in. Gloaguen: context files useful for non-standard practices.
  One note that this came out of his work meetings. 25 components, one sentence, the artifact as the place to look.
  (evidence: agentsmd-practices; repo: trove p1, idea.md)
- [x] C3. How deep a plan goes: frontend components vs areas; backend route with required and optional parameters vs
  "change this route"; ExecPlans; too shallow / right / too deep, labelled a proposal.
  (evidence: plans-depth, research-shallow, me-route)
- [x] C4. The main example, the bug: Traefik reproduce, Khatib expected behaviour; the checklist labelled as written
  for the page and not run. (evidence: traefik-reproduce, arxiv-expected)
- [x] C5. A standard that already exists: OpenAI Harness engineering docs layout; his three-line pointer block; link
  repo-docs-vs-llm-wiki. (evidence: oai-toc, oai-docs; repo: claude-skills/drive/docs-convention.md)
- [x] C6. Who reads a standard: the agent and the person who runs the factory, two or three sentences.
  (repo: idea.md handoff)
- [x] C7. Sahar Carmel, cut to one short paragraph at the end of C2 (revision 3): team leads own the standards, agents expose the lack of them, a company in chaos needs
  a standardization layer; paraphrase only, Trove disclosure, one clause that the post goes further.
  (evidence: sahar-owners, sahar-expose, sahar-chaos, sahar-who)
- [x] C7b. Four more starting standards from the artifact (revision 3, Yotam: longer, with more standards examples):
  story (09-spec), intake (07), review (15), PR size (17), verification (14), each with a too shallow / too deep pair
  from the study and a closing "your version will differ because ..." line. (evidence: story-acceptance, intake-dup,
  review-noblock, pr-size, verify-tests, artifact-standards; studies: ~/dev/learn-research/software-factory-standards)
- [x] C8. Start small and iterate: no need to decide every standard first; small tasks first; a few standards in
  mind; one standard per gap per iteration; diagram. Close: product and UX get their own post; contact.
  (repo: thesis.md raw feedback)
- [x] C9. Revision 3 addition (Yotam): the feedback loop is what makes the iteration work, always watch your standards
  (end of C8); close with Mesillat Yesharim 3:12, Hebrew and English. (evidence: mesillat-3-12-he, mesillat-3-12-en; thesis.md raw)
- [x] C7c. Twenty standards to open (before C8): 34 standards in the artifact, 20 linked to their Standard tab; starting points
  a team replaces. (repo: artifact URL in repos.json)
