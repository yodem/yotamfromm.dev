# Software factory series: plan (developer, English; Yotam's series, opened 2026-11-26)

Source of the parts: Yotam's ten components (content-runs/software-factory-foundations/idea.md) and his research:
Trove `cmwtqlsfo3luy0jqbrki78g8z` (Software Factory Field Research & Decision Guide) and the Factory Builder artifact
data (20 components, 83 practices, build sequence). Every post follows R-DW-01..17: his real tools, honest gaps, a diagram.
Rule for every post: a tool appears only if he has run it (R-DW-14); a gap is stated as a gap.

| # | slug | covers (his parts / research components) | status |
|---|---|---|---|
| 1 | software-factory-foundations | the ten parts, opener | draft, PR #29 |
| 1b | factory-of-the-soul (together) | companion | draft, PR #29 |
| 2 | software-factory-intake | 1 task definition, 2 intake channels; research 1 intake, 2 triage, 3 spec | drafting |
| 3 | software-factory-planning | 3 planning attacked from several aspects; research 4 decision surface (builds on planning-in-claude-code, no repeat) | idea |
| 4 | software-factory-building | 4 building by method; research 5 context layer, 6 workflow, 7 environment, 8 topology, 9 implementation loop | idea |
| 5 | software-factory-review | 5 review vs project and world standards; research 11 review, 12 merge gates | idea |
| 6 | software-factory-testing | 6 unit → integration → QA on a preview; research 10 verification | idea |
| 7 | software-factory-ship-and-watch | 7 deploy, 8 post-deploy agent, 9 incidents; research 13, 14 | waits: his own gaps, needs something he has built and run first |
| 8 | software-factory-feedback-loop | 10 the loop (his "most important"); research 15 run records, 16 retro, 18 metrics, 20 evals | idea |
| 9 | software-factory-foundations-layer | research 17 security, 19 human roles, autonomy levels and build order | idea |

Open for Yotam: register the series `software-factory` in web/content/labels.json (one mode per series; the together
companion cannot join it as is); his updated Factory Generator artifact, when he shares it, is re-read against every post.

## Revision 2026-11-26 (Yotam)
"For the introduction to the software factory, I'm thinking about doing at least two additional blogs: 1. About the core components 2. About the additional components and the non-relevant components that I think are not really necessary although people do use them. This is the structure I think I will take."
New order: 1 software-factory-foundations (opener) → 2 software-factory-core-components → 3 software-factory-beyond-the-core
(additional, and the parts to skip; the skip list is proposed from his research verdicts and waits for his yes) → deep dives
(software-factory-intake is the first; the rows 3-9 above become optional deep dives). Each post: options, then what he recommends,
close to the Sochnei HaBina podcast ep. 34. All drafts in PR #29.

## Revision 2026-11-26 (Yotam, /content revise)
"im not sure who is the first one to publish and not what is the intake blog about? seems like i only want [software-factory-foundations] ? and dont mention so much what i do since I didnt decide you, just mention that I will share in the end of this series what is the artifact I have made after my reasearch on it to help me customise my factory for my personal projects and my work"
Applied: the intake post is removed from the site (its run folder stays in git); the series is the opener, core components, beyond the core, and it ends with the artifact he built from the research. His own tools and setup are no longer described in the opener or the core post; each post points to the artifact at the end of the series.

## Addition 2026-11-27 (Yotam: reference thesoftwarefactory.site, add its layers to the next posts)
The three overview posts are live; the next posts are the deep dives above. The site thesoftwarefactory.site (Ofir Makmal, Marshal) is now in the source library. Its layers, the crosswalk to the 20 components and the deep-dive posts, contrasting voices and the borrow list for the artifact are in `content-runs/software-factory-series-marshal-layers.md`. Rules: one voice among 2-4 per section, CC BY 4.0 attribution, vendor-adjacent flag, Lights Out and factorymeter are the source's tools (R-DW-14).

## Addition 2026-12-17 (Yotam's handoff: the standards post)
Slot: the first deep dive after the three overview posts (foundations, core components, beyond the core):
`software-factory-standards` (developer, English, draft PR). It sits above the per-component deep dives in the table,
because each of them can then open with that component's standard. It counts 25 components (his Trove book
`cmxhsaz2l103o0lmjwob58bdj`: the opener's twenty plus product, baseline and three product checks) and says so in the post.
Product and UX get their own post next (his handoff). Proposed slot; Yotam confirms the order at review.
