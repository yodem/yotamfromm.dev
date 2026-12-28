# Site copy: the exact text, one section per id

This is the single source of the site's words. Each `## <id>` becomes an element with that `id` in `dist/`.
Each id is mapped to its Trove page in `sources.md`. Change words here first, then in `src/`.

## home-dev
Page: `/`, left half (top on phone). Theme: developer.
- Kicker: `the developer`
- Title: I build tools that let AI agents do careful work.
- Line: Claude Code plugins, multi-agent workflows, and writing pipelines that check every citation against its source.
- Link: Enter → `/developer/`

## home-phil
Page: `/`, right half (bottom on phone). Theme: philosopher.
- Kicker: `the philosopher`
- Title: I study Jewish thought and philosophy.
- Line: At Bar-Ilan University: Hermann Cohen, Levinas, medieval Kabbalah, and the Talmud's anonymous voice.
- Hebrew line (he, rtl): מחשבת ישראל ופילוסופיה
- Link: Enter → `/philosopher/`

## home-seam
Page: `/`, centered over the seam.
- Name: Yotam Fromm
- Under it: one person, two desks

## dev-intro
Page: `/developer/`.
- H1: Yotam Fromm, developer
- Lead: I build agentic AI tooling: Claude Code plugins, multi-agent workflows and the guardrails that keep them honest. Much of what I build serves scholarship: tools for writing, citing and reading Jewish texts.
- Note: I work at Sefaria, the open digital library of Jewish texts. (Link "Sefaria on GitHub" → https://github.com/Sefaria)

## dev-projects
Page: `/developer/`. Heading: Things I've built. Each card: name, one line, links.
1. **academic-writer**: A Claude Code plugin that takes a humanities researcher from a rough topic to a footnoted Hebrew or English article in Word. It drafts in the writer's own style and checks every citation against the sources. Links: Code → https://github.com/yodem/academic-writer · Guide → https://yodem.github.io/academic-writer/
2. **agentic-label-engineering (ALE)**: A zero-LLM command-line tool for multi-agent coding work. Each task gets a typed label (owner, allowed files, two to five acceptance commands), and only `ale verify`, which runs those commands itself, can mark a task done. MIT licensed. Links: Code → https://github.com/yodem/agentic-label-engineering · Explainer → https://yodem.github.io/agentic-label-engineering/
3. **learn-toolkit**: `/learn <subject>` for Claude Code. It deep-dives a technology, a philosophical concept or a Jewish text, routing research across web search, a personal library and Sefaria. Links: Code → https://github.com/yodem/learn-toolkit
4. **hebrew-book-producer**: Takes a Hebrew manuscript through the stages of Israeli book production: appraisal, literary and linguistic editing, two-pass proofreading and a typesetting brief. Links: Code → https://github.com/yodem/hebrew-book-producer
5. **maagarim-reader**: Checks verbatim Mishnah, Tosefta and Bavli quotations in a Word document against the manuscript witnesses in Maagarim, and adds vowel points to Bible quotations through Sefaria's public API. Links: Code → https://github.com/yodem/maagarim-reader
6. **jewish-philosophy**: A Hebrew-first, right-to-left platform for Jewish philosophy education, with articles, video, questions and answers, and a glossary. Next.js on a Strapi CMS. Links: Code → https://github.com/yodem/jewish-philosophy · Site → https://religousphilosophy.com
7. **anki**: Turns academic books into study material: EPUB to Markdown with plain Python parsing, then Anki flashcards. Links: Code → https://github.com/yodem/anki

## dev-practice
Page: `/developer/`. Heading: How I work. Three short items.
1. **Measure the harness, then simplify.** I built a multi-agent orchestration plugin, then trialled it against simpler Opus-based runs. Quality matched on hidden tests, and the simpler runs took 1.1 to 2.8 times less time and 1.6 to 2.6 times less cost. So I retired it.
2. **Code accepts the work, not the model.** In ALE a task is accepted only when its acceptance commands pass, run by the tool and not reported by the agent.
3. **Keep a library agents can read.** My notes live in a personal LLM wiki on Andrej Karpathy's pattern, plus a register of engineering practices, each one weighed by the tier of its source and marked adopt, trial, assess or hold.

## dev-links
Page: `/developer/`, end. Heading: Elsewhere.
- GitHub → https://github.com/yodem
- The other side → `/philosopher/`

## phil-intro
Page: `/philosopher/`.
- H1: Yotam Fromm, philosopher
- Lead: I study Jewish thought and philosophy at Bar-Ilan University. I read modern Jewish philosophy beside medieval Kabbalah and rationalist commentary, and I try to bring careful tools to old texts.

## phil-epigraph
Page: `/philosopher/`, under the intro, as a sidenote in the margin (C's commentary idea).
- Hebrew (he, rtl): טוֹבִים הַשְּׁנַיִם מִן־הָאֶחָד
- English: Two are better than one. (Ecclesiastes 4:9)

## phil-study
Page: `/philosopher/`. Heading: Reading this year (2026–27). The list is English with the Hebrew course title beside it (he, rtl).
- The religious philosophy of Hermann Cohen · הפילוסופיה הדתית של הרמן כהן
- Emmanuel Levinas: ethics and the philosophy of Judaism · עמנואל לוינס: אתיקה והפילוסופיה של היהדות
- The idea of hope in modern Jewish thought · רעיון התקווה במחשבה היהודית המודרנית
- Jewish thought today: formative tensions · המחשבה היהודית בעת הזאת: מתחים מעצבים
- Aesthetics and ethics in the modern era · אסתטיקה ומוסר בעת החדשה
- Philosophy of the emotions in the modern era · פילוסופיה של הרגשות בעת החדשה
- Ontology and phenomenology: the reality of relation · אונטולוגיה ופנומנולוגיה: ממשותו של היחס
- Experience and the unity of consciousness · חוויה והתנסות: שאלת אחדות התודעה
- Basic concepts in prophetic literature · תפיסות יסוד בספרות הנבואה
- Selected readings: Sefer HaKane · קריאות נבחרות: ספר הקנה
- Selected readings: Sefer HaPeliah · קריאות נבחרות: ספר הפליאה

## phil-research
Page: `/philosopher/`. Heading: Questions I'm working on. Topic only: no status, no drafts.
1. **Creation in R. Joseph ben Shalom Ashkenazi**: his doctrine of creation, read against Aristotle and Maimonides.
2. **Myer Joel Wigoder (1855–1933)**: migration and the grief of exile in the writings of a Lithuanian-born rabbi in Dublin.
3. **R. Shemarya ha-Ikriti on the Song of Songs**: a rationalist commentary and its sources.
4. **Dating the Talmud's anonymous layer**: can computational reading of the Bavli test Halivni's and Friedman's view that the stam is late against Brody's claim that some of it is earlier than the Amoraim who cite it?
5. **Second Temple vocabulary**: how cultic terms such as מזבח and θυσιαστήριον move across Second Temple literature.

## phil-tools
Page: `/philosopher/`. Heading: Where the two meet.
- Line: Many of the developer's tools started at this desk: academic-writer for writing with sources, maagarim-reader for checking Talmud quotations, learn-toolkit for reading a Jewish text in depth, and a plugin for writing source-verified divrei Torah.
- Link: See the tools → `/developer/#dev-projects`
- The other side → `/developer/`

## footer
All pages.
- © 2026 Yotam Fromm · No tracking, no cookies.
- Light / dark toggle (button, aria-label "Switch light or dark").
