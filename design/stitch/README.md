# Stitch design record (site v2, 2026-10-22)

Built on site B's direction (experiment 2, run c-1). B's own Stitch project (`projects/4353743906577468596`) was left
untouched as the record of B.

## Why four projects
Stitch generations finish on its side (the project's `updateTime` advances) but never appear in `list_screens` or
`screenInstances` for these projects, which is the same thing site B hit. The only retrievable artefact is the project
thumbnail, which is the project's first screen. So each screen got its own project, and its thumbnail is that screen.

## Projects, design systems and screens
| Screen | Project | Design system (asset) | Thumbnail file | Local copy |
|---|---|---|---|---|
| Philosopher home | `2111383417060476744` "Yotam Fromm — Site v2 (two modes)" | Tekhelet `17238006118530234761` | `40a1fce22ef34078859b8be973b9027c` | `phil-home.png` |
| Home | `5302933187539037392` "… · Home" | Threshold `6934547085153085470` | `8b48599697a44ae8a44536d5d5136169` | `home.png` |
| Developer home | `16027847285589326122` "… · Developer home" | Workbench `14977893828652333863` | `7c371f368ba14d039f094cc6d44d87ae` | `dev-home.png` |
| Philosopher article | `35285832042496516` "… · Philosopher article" | Tekhelet `11467114496562866406` | `81f87661d541497c85c7fa5137b41a68` | `phil-article.png` |

The first project also holds Workbench (`8384493055996051340`) and Threshold (`1895898086325337343`), plus two more
generations (home, dev home) that ran there but can't be retrieved.

## Design systems (the same three in every project)
| Name | Seed | Neutral | Headline / body / label | Shape |
|---|---|---|---|---|
| Workbench (Developer) | `#0B6E4F` | `#F4F6F4` | Space Grotesk / Inter / JetBrains Mono | 4px, cards, 24px grid |
| Tekhelet (Philosopher) | `#1F3FA0` | `#F4F6FA` | Bodoni Moda / Source Serif 4 / IBM Plex Sans (Condensed in the build) | 0 radius, double rules |
| Threshold (Home) | `#151716` | `#F2F3F2` | Space Grotesk / Inter / JetBrains Mono | neutral |

## What was taken
- **Philosopher home:**
  - the centred masthead: the name in Bodoni, double rules around a caps nav, a small kicker line;
  - the epigraph above the headline;
  - the **daf**: a central "Questions I'm working on" column between two gloss columns (Series | Reading this year);
  - roman numerals in blue, `[TAG]`-style blue caps series labels, blue dashed sample badges.
- **Home:**
  - two doors as one joined threshold with a seam, each dressed in its own mode;
  - a "graph card" with a header line and a verified status in the dev door;
  - a boxed daf schema between double rules, an italic Bodoni button and centred caps links in the phil door;
  - an epigraph band.
- **Developer home:**
  - a mono path line over a start-aligned headline;
  - the graph card (header `graph: …`, status, footer line);
  - "How I work" as numbered tiles (`01` chips);
  - the log as a bordered panel of rows with kind chips;
  - project cards with outlined kind chips.
- **Philosopher article:**
  - a white sheet with a centred head, a double-ruled abstract, keywords and numbered sections;
  - notes with back-links, a bibliography and a cite box;
  - **marginal columns beside the sheet** (built as Contents | paper | Glosses).

## What was rejected
- **Invented facts.** Stitch wrote all of these; none are in facts.md:
  - journals ("Journal of Jewish Thought & Philosophy", "Harvard Theological Review") and an affiliation ("Faculty of Jewish Studies");
  - dates (Hebrew and Gregorian) and post titles;
  - numbers ("14,820 cross-references", "64%", "500 test suites", series counts, page counts), version numbers and stacks (`v1.4.2`, `Python / AST`);
  - "Jerusalem / Ramat Gan", interest tags ("Distributed Agents & Graph RAG"), `root@station`, "REF: 00-YF";
  - the rewritten project and practice summaries, and the made-up quotation and bibliography in the article.
- **Imagery and links:**
  - the person-silhouette icon in the photo placeholder (replaced by a scene motif or a generic picture frame);
  - extra nav items ("Threshold", "Writings", "Colophon").
- **Stitch's HTML.** It is not shipped: it loads Tailwind from a CDN and images from googleusercontent. The design was
  ported into our own token CSS (`src/styles/`).
