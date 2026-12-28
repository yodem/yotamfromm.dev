# Sources notes (interim, 2026-12-11; not yet the sources.md contract)
Mode together, type post, series yahadutechnologia #32 (next free number).
## Rambam, Mishneh Torah, Prayer (Sefaria, Torat Emet)
- Tefila 6:2-3: "וכן אם רצה להוסיף בכל ברכה וברכה מן האמצעיות מעין הברכה מוסיף ... היה לו חולה מבקש עליו רחמים בברכת חולים כפי צחות לשונו" — note: "אם רצה" = permission, not obligation.
- Tefila 1:2-3 (שואל צרכיו ... כל אחד לפי כחו); 4:15-16 (כל תפלה שאינה בכונה אינה תפלה; צריך לישב מעט קדם התפלה כדי לכון את לבו; לא יעשה תפלתו כמי שהיה נושא משאוי ומשליכו).
## AI (opened by research agent, quotes verbatim in transcript)
Anthropic "Effective context engineering for AI agents" (2025-09-29); Chroma "Context Rot" (2025-07-14); Shi et al. 2023 arXiv 2302.00093; Liu et al. "Lost in the Middle" arXiv 2307.03172; Breunig "How Long Contexts Fail" (2025-06-22); Laban et al. "LLMs Get Lost in Multi-Turn Conversation" arXiv 2505.06120 (39% drop; "do not recover"); Claude Code best practices (/clear after two failed corrections); Anthropic "Be clear and direct"; Willison on context engineering.
Gap: no source measures fix-cost vs precise-prompt cost in time/money.
## TODO: Trove librarian/reader pass (user asked for his library), then thesis on artifact.

## Trove readers (2026-12-11)
### Rambam (מורה נבוכים, מקבילי 2024, cmorh90jv0u5pk30z1p05ygx9)
- III:51 p.181 ¶17: "ואם אתה מתפלל בהנעת שפתיך כאשר אתה פונה אל הקיר וחושב על משאך ומתנך; ... אתה עושה אותה באבריך כמו החופר בור באדמה או חוטב עצים מן היער, מבלי להתבונן על משמעות אותו מעשה, לא מיהו מקורו ולא מה תכליתו – אל תחשוב שהשגת תכלית"
- III:51 p.181 ¶17: "ודע שכל מעשי העבודות הללו, כמו קריאת התורה והתפילה ועשיית שאר המצוות – אין תכליתם אלא לאמן אותך בעיסוק בציווייו יתעלה על פני עיסוק בענייני העולם הזה"
- III:51 ¶18: "הדבר הראשון שתטיל על עצמך הוא לפַנות את דעתך מכל דבר כאשר אתה קורא קרית שמע ומתפלל..."; next: "ואפילו בכל הברכות תתכוון בהן להתבונן במה שתבטא בשפתיך ולבחון את משמעותו."
- III:51 ¶17 Jer 12:2 "קָרוֹב אַתָּה בְּפִיהֶם, וְרָחוֹק מִכִּלְיוֹתֵיהֶם"
- III:52 p.182 ¶3 (repetition trains the person); III:32 p.162 ¶12 (prayer near the first intention).
- AGAINST: III:51 ¶18 needs belong to meals/bath, not prayer: "הטל על עצמך אחר כך להעסיק את מחשבתך בצרכיך או במותרותיך… בזמן אכילתך או שתייתך או בהיותך במרחץ"; kavana = toward God, for the learned (¶13).
- Twersky not in library; Trove Mishneh Torah copy has only stub pages for Hilchot Tefila → cite Sefaria (Torat Emet).
### AI (Trove)
- Engineering Playbook cmopl3r780n86k30z1gavurro p.16: "The more precise your instructions, the fewer corrections you will need. Claude can infer intent, but it cannot read your mind." / "...A clean session with a better prompt almost always outperforms a long session with accumulated corrections." / AGAINST: "Vague prompts can be useful when you are exploring and can afford to course-correct."
- p.36: "'The tests are failing' forces discovery... 'Fix the failing test in utils.test.ts' costs one Read." / "turn 40 also re-reads the 39 before it."
- Prompting Best Practices cmlxqik0w02lhqj0zd6ponysg p.4: "Ambiguous or underspecified prompts across multiple turns reduce both token efficiency and sometimes performance"; "Invest in a rich initial brief..."; "Models degrade with turn count faster than with token count." p.3 "Tends to create extra files, unnecessary abstractions, and unrequested flexibility." p.2 golden rule.
- Way of Work cmv2pma4n0kqi0jl9opqfqys7: p.37 (2026-11-10) "a brief said `git checkout -- tsconfig.json .`, the subagent read the full stop as a path and wiped the tree's uncommitted work."; p.36 (2026-11-15) "18 months" briefed as "2025-05 or later" → stale sources; p.159 (2026-11-13) server build idle two hours; "Each one cost time or would have produced a false "done" signal; all are cheap to check up front."; p.50 SPC-01 "The agent executes the contract exactly — including when the contract is wrong."; AGAINST SPC-02 over-investing.
