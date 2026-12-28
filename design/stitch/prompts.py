# Stitch prompts for Task 2 (DESIGN.md v0). python3 prompts.py > prompts.json
import json

COMMON = """LANGUAGE AND DIRECTION: The whole page is Hebrew, right-to-left (dir=rtl, lang=he). Layout mirrors for RTL: the first scan point is the TOP RIGHT. Latin text appears only inside code/terminal lines (left-to-right islands).
HEADER (persistent, one row, full width): at the top RIGHT the name "יותם פרום" as the home link (wordmark, no logo icon). Then section links: {nav}. The current section "{current}" is marked with BOTH bolder weight AND an underline. A visible search input with placeholder "חיפוש באתר" about 28 characters wide. A three-segment mode switch with all words visible: "מפתח" | "בזה וגם מזה" | "פילוסוף" (current: {mode}). A small sun/moon theme toggle button.
BANNED: no small uppercase eyebrow/kicker labels above headings; no nested cards; no grid-paper background; no identical card grids; no 01/02/03 numbering; no gradient text; no glows; no photos of people (the portrait is a dashed placeholder box labelled "מקום לתמונה"); no stock photos.
SAMPLE LABEL: items marked (דוגמה) show a small dashed tag "דוגמה".
FONTS (Google Fonts): {fonts}.
COLOURS: {colours}
"""

PHIL_NAV = '"בית", "רשימות", "מאמרים", "לימודים", "סדרות", "אודות"'
DEV_NAV = '"בית", "פרויקטים", "כתיבה", "איך אני עובד", "קורות חיים", "אודות"'
HOME_NAV = '"מפתח", "בזה וגם מזה", "פילוסוף", "אודות", "צור קשר"'

PHIL_FONTS = 'headings in Frank Ruhl Libre (light 300-500, large), body in Noto Serif Hebrew 18px line-height 1.6, margin notes in Noto Rashi Hebrew'
DEV_FONTS = 'Miriam Libre for headings and body (Hebrew), JetBrains Mono for every command, code and log line'
HOME_FONTS = 'the verse and headings in Frank Ruhl Libre, margin commentary in Noto Rashi Hebrew, terminal lines in JetBrains Mono, UI text in Miriam Libre'

PHIL_LIGHT = 'warm paper #FAF6EE, endpaper #F1E6D6, sepia ink #2A211B, muted #6B5A4C, rose-red #C0545D as the COMMITTED colour owning 30-60% of key surfaces (masthead band, newest-piece band), deep binding red #7A1F2B, binding-thread gold #B08A3E for thin rules and marks, hairline rules #D9CDB8. Square-ish 2px corners. Feels like book cloth, binding thread and endpapers, not plain cream.'
PHIL_DARK = 'DARK THEME: deep binding-brown background #1C1513, surface #271D1A, text #EFE5D6, muted #BFAE9A, rose #E07B83 as the committed colour, deep red band #5C1A24, thread gold #D3AE62, rules #3E302A.'
DEV_LIGHT = 'workbench paper #F5F6F2, white surfaces, ink #141A20, muted #4C5864, dark terminal panels #10161D with light text, verified teal #1E8A73, prompt amber #C98318, agent/diff indigo #5B5BD6, rules #D5DBD8. 8px radius, terminal panels 10px. Colourful and alive, many developer signs: prompt lines, agent logs, diff views, a verified-node graph.'
DEV_DARK = 'DARK THEME: background #0E1318, surface #151C24, text #E3EAF0, muted #9AA9B6, terminal #0A0F14, teal #46C9A8, amber #F0B45A, indigo #8E8EF5, rules #26313C. NOT near-black with a single neon pop: three accents used for meaning (teal = verified, amber = prompt, indigo = agent).'
HOME_LIGHT = 'both worlds meet: warm paper #FAF6EE with rose-red #C0545D and binding red #7A1F2B for the philosopher side, dark terminal #10161D with verified teal #1E8A73 and amber #C98318 for the developer side, sepia ink #2A211B.'
HOME_DARK = 'DARK THEME: background #1C1513 (deep binding-brown), text #EFE5D6, rose #E07B83, terminal #0A0F14, teal #46C9A8, amber #F0B45A.'

VERSE = 'טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ כִּי יְרֵא אֱלֹהִים יֵצֵא אֶת כֻּלָּם.'

def c(nav, current, mode, fonts, colours):
    return COMMON.format(nav=nav, current=current, mode=mode, fonts=fonts, colours=colours)

HOME_A = f"""Desktop home page of a personal website of Yotam Fromm, a software engineer who also studies Jewish philosophy. Concept "Hold both".
FIRST VIEWPORT (the thesis): a composition like a page of Talmud (daf): in the CENTRE column, large, the verse with full vowel points: "{VERSE}" and under it the source "קהלת ז, יח". In the RIGHT margin column (read first in RTL): a small dark terminal panel showing a recorded agent run that checks this verse's citation, monospace lines, left-to-right:
$ verify-citation "Ecclesiastes 7:18"
→ fetching sefaria.org/Ecclesiastes.7.18
→ comparing word by word: 15/15 match
→ vowel points: match
✓ verified
ending in one clear teal verified check mark. In the LEFT margin column: a short commentary note in Rashi script style: "שתי ידיים: אחת על הקוד ואחת על הספר" with a (דוגמה) tag. Thin gold binding-thread rules separate the columns.
SECOND: "יותם פרום", one line "מהנדס תוכנה בכיר בספריא · לומד מחשבת ישראל באוניברסיטת בר-אילן", tagline "בונה כלים זהירים לקריאת טקסטים עתיקים", the dashed portrait placeholder.
THIRD: TWO large DOORS on the two sides with a narrower THIRD door standing ON THE SPINE between them, joined to both by gold binding-thread stitches. The middle door "בזה וגם מזה" is warm paper with a small dark terminal island inside it, rose and teal together, newest piece "יהדוטכנולוגיה, חלק 1: למה דווקא עכשיו" (דוגמה), one link "לבזה וגם מזה". The side doors are each dressed in its own world. Right door "פילוסוף": rose-red book-cloth panel with a page-corner fold, a margin line, the newest piece "שניים טובים מן האחד: שאלות שאני עובד עליהן" (דוגמה), one button "לשולחן הפילוסוף". Left door "מפתח": dark terminal panel showing "$ cd ~/developer" and a teal verified node, newest piece "Claude כותב, Codex סוקר" (דוגמה), one button "לשולחן המפתח". Show the left door in its hover state: the panel lifted slightly and a new terminal line typed.
FOURTH: ONE newsletter for everything: heading "המכתב השבועי של יותם", line "כל מה שחדש באתר, פעם בשבוע", email field, button "הרשמה". No list checkboxes.
FOOTER: the full verse small, links.
""" + c(HOME_NAV, "בית", "none", HOME_FONTS, HOME_LIGHT)

HOME_B = f"""Desktop home page of a personal website of Yotam Fromm, a software engineer who studies Jewish philosophy. Concept "The split verse": a completely different composition from a centred page.
FIRST VIEWPORT: the screen is split vertically into TWO HALVES joined by a central spine drawn like a book's binding thread (gold stitches). RIGHT HALF = warm paper (#FAF6EE) with rose-red; LEFT HALF = dark terminal (#10161D). The verse runs ACROSS the spine: on the right half, large serif with vowel points "טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה"; on the left half, the same size but set in the terminal as a typed line "וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ" with a teal check after it. ON THE SPINE itself, centred, a narrow vertical third door "בזה וגם מזה" (warm paper with a teal and rose stitch, a small terminal island, one link "לבזה וגם מזה") and under it "קהלת ז, יח". Each half IS a door: the right half carries "פילוסוף", a short line "רשימות ומאמרים על מחשבת ישראל" and one link "לשולחן הפילוסוף ←"; the left half carries "מפתח", "כלי בינה מלאכותית לעולם המחקר" and one link "לשולחן המפתח ←". The left half is shown in hover state: slightly wider, a log line appearing "→ opening developer desk".
BELOW: a horizontal strip with "יותם פרום", "מהנדס תוכנה בכיר בספריא · לומד מחשבת ישראל באוניברסיטת בר-אילן", dashed portrait placeholder.
THEN: "חדש באתר": ONE time-ordered list mixing both modes, each row marked with its mode by colour (rose = פילוסוף, teal = מפתח, gold = בזה וגם מזה): "שניים טובים מן האחד" (דוגמה), "יהדוטכנולוגיה, חלק 1: למה דווקא עכשיו" (דוגמה), "Claude כותב, Codex סוקר" (דוגמה), "שערים דטרמיניסטיים במקום שיפוט של מודל" (דוגמה).
THEN ONE newsletter for everything: "המכתב השבועי של יותם", "כל מה שחדש באתר, פעם בשבוע", email, "הרשמה". FOOTER with the full verse "{VERSE}".
""" + c(HOME_NAV, "בית", "none", HOME_FONTS, HOME_LIGHT)

DEV_A = """Desktop home page of the DEVELOPER desk of Yotam Fromm's site. He does AI enablement: correct use of AI, from LLM wikis and knowledge bases to automations and agentic coding. Shown, not sold: no "hire me", no call-to-action in the hero.
HERO: a large dark terminal window (title bar "~/developer", traffic-light dots) showing a REAL recorded agent run, monospace, left-to-right:
$ claude "/academic-writer:draft --topic 'hope in modern Jewish thought'"
● planning outline (6 claims)
● sources: 14 passages from Sefaria, 3 from library
● drafting in Hebrew, writer's voice profile loaded
● citation check: 31/31 quotes match source word for word
✓ draft ready for review
with the teal ✓ line highlighted. Next to the terminal (right side in RTL) the heading "אני בונה כלים שעושים בינה מלאכותית אחראית יותר" and one line "מהנדס תוכנה בכיר בספריא. בונה תוספים ל-Claude Code לעולם המחקר."
SECTION "על מה אני עובד עכשיו": THREE project STORIES as rows (not identical cards): each row = name, problem → what I built → what changed, plus a small visual: academic-writer ("תוסף ל-Claude Code שלוקח חוקר מנושא גולמי למאמר עם הערות שוליים, ובודק כל ציטוט מול המקור") with a small diff view; learn-toolkit ("/learn לכל נושא: טכנולוגיה, מושג פילוסופי או טקסט יהודי") with an agent routing graph where one node is a teal verified node; hebrew-book-producer ("מוביל כתב יד עברי דרך שלבי הפקת ספר") with a pipeline of stages.
SECTION "כתיבה אחרונה": a time-ordered list with dates and mono tags: "Claude כותב, Codex סוקר" (דוגמה), "שערים דטרמיניסטיים במקום שיפוט של מודל" (דוגמה), "ניסוי עם בדיקות נסתרות" (דוגמה).
SECTION "איך אני עובד": unnumbered short practices, each preceded by a prompt glyph "❯": "קוד דטרמיניסטי במקום שיפוט של מודל", "סוקר ממשפחת מודלים אחרת", "בדיקה לפני הצהרה".
END: a quiet line "רוצים לדבר על זה? צרו קשר" as a plain link.
""" + c(DEV_NAV, "בית", "מפתח", DEV_FONTS, DEV_LIGHT)

DEV_B = """Desktop home page of the DEVELOPER desk of Yotam Fromm's site (AI enablement: LLM wikis, knowledge bases, automations, agentic coding). A DIFFERENT composition from a terminal hero: the whole page is laid out like a code editor / IDE workbench.
LAYOUT: a slim activity rail at the far right (RTL) with icons; next to it an "explorer" side panel listing the site sections as a file tree: projects/, writing/, practices/, cv.md. The main area has TABS at the top: "academic-writer.md", "learn-toolkit.md", "hebrew-book-producer.md"; the active tab shows the project story as rendered Hebrew prose with a header "academic-writer", the story problem → built → changed, and on the side a split DIFF VIEW (red/green lines) of a citation being corrected: "- כפי שכתב הרמב\"ם" / "+ כפי שכתב הרמב\"ם (מורה נבוכים ג, נא)". At the bottom a docked TERMINAL / AGENT LOG panel with tabs "agent" and "tests", showing lines: "✓ 168 tests passed", "● reviewer (codex): 0 critical", "✓ citation check 31/31".
Below the workbench, outside it: "כתיבה אחרונה" as a git-log style list (short hash, date, title): "Claude כותב, Codex סוקר" (דוגמה), "שערים דטרמיניסטיים במקום שיפוט של מודל" (דוגמה). A status bar at the very bottom of the workbench: branch "main", "עברית", "RTL", and a quiet link "רוצים לדבר על זה? צרו קשר".
""" + c(DEV_NAV, "בית", "מפתח", DEV_FONTS, DEV_LIGHT)

PHIL_A = """Desktop home page of the PHILOSOPHER desk of Yotam Fromm's site: he shares ideas on Jewish thought and philosophy and invites conversation. Reading mode: the newest piece leads.
MASTHEAD: a full-width rose-red (#C0545D) book-cloth band carrying the header and, inside it, a thin gold binding-thread stitch line along its bottom edge.
NEWEST PIECE (first viewport, large): a wide image area (an abstract illustration in the site's style: concentric circles and margin lines like a manuscript page, deep reds and gold, no people, no text) beside the title "שניים טובים מן האחד: שאלות שאני עובד עליהן" (דוגמה), the first three lines of the text, "רשומה · 6 דקות קריאה", and one link "להמשך קריאה ←".
RECENT: "חדש" a time-ordered mixed list, each row with a type mark ("רשומה" or "מאמר") in rose small text, title, date, one-line summary: "תקווה בלי הבטחה: הרמן כהן ורעיון המשיח" (מאמר, דוגמה), "ספר הקנה: מה קורה כשמפרשים מצווה כסוד" (רשומה, דוגמה), "לוינס ושאלת הפנים" (רשומה, דוגמה).
INTERESTS: "תחומי עניין" as entry points (not cards): categories as large serif words with counts — "מחשבה יהודית מודרנית", "קבלה בימי הביניים", "פרשנות רציונליסטית", "פילוסופיה של הרגשות" — and SERIES with "חלק n מתוך m": "יהדוטכנולוגיה (סדרה)".
SUBSCRIBE: an endpaper-coloured (#F1E6D6) band: "המכתב השבועי של יותם: כל מה שחדש באתר", email field, "הרשמה".
NO "reading this year" section.
""" + c(PHIL_NAV, "בית", "פילוסוף", PHIL_FONTS, PHIL_LIGHT)

PHIL_B = """Desktop home page of the PHILOSOPHER desk of Yotam Fromm's site, as a FOLIO: a different composition — the page itself is a manuscript leaf.
LAYOUT: a centred reading column framed by wide margins, like a daf. The header sits in a deep binding-red (#7A1F2B) strip at the top with the name in light type. Under it, the NEWEST PIECE is the central text of the folio: a large serif title "שניים טובים מן האחד: שאלות שאני עובד עליהן" (דוגמה), a drop-cap opening paragraph in rose-red, an abstract illustration panel above it (concentric circles, binding thread, deep reds, no people, no text). In the RIGHT margin, small Rashi-script notes link to other pieces: "ראו גם: תקווה בלי הבטחה" (דוגמה), "סדרה: יהדוטכנולוגיה, חלק 2 מתוך 5". In the LEFT margin, a vertical list "אחרונים" of the five recent titles with type marks (רשומה / מאמר) and dates.
BELOW the folio: "תחומי עניין" as a single line of rose-red serif words separated by gold diamond marks: מחשבה יהודית מודרנית ◆ קבלה ◆ פרשנות רציונליסטית ◆ פילוסופיה של הרגשות ◆ יהדוטכנולוגיה.
SUBSCRIBE: a rose-red band "המכתב השבועי של יותם", email, "הרשמה".
""" + c(PHIL_NAV, "בית", "פילוסוף", PHIL_FONTS, PHIL_LIGHT)

ARTICLE = """Desktop ARTICLE page (academic paper format) on the PHILOSOPHER desk of Yotam Fromm's site. Reading mode.
ARTICLE HEAD: a rose-red (#C0545D) band holding: type "מאמר", the title "תקווה בלי הבטחה: הרמן כהן ורעיון המשיח" (דוגמה), byline "יותם פרום", date, "18 דקות קריאה".
IMAGE: a wide illustration made from the article's own content (abstract: a horizon line and concentric circles in deep reds and gold, no people, no text), with aspect ratio 21:9.
ABSTRACT: a bordered abstract block with keywords.
BODY: a 40rem reading column of Hebrew serif text 18px/1.6 with numbered section headings, an indented block quote from a source with its reference, footnote numbers. On wide screens: the RIGHT margin holds "תוכן העניינים" (contents, current section highlighted), the LEFT margin holds glosses in Rashi script next to the paragraphs they explain.
END OF READING (in this order): "תגובות" — a comments section with two short comments and a form (name, optional email "לא יוצג", comment, button "פרסום תגובה"); then "הבא בתור" — two related pieces from the same series; then a subscribe band "המכתב השבועי של יותם".
""" + c(PHIL_NAV, "מאמרים", "פילוסוף", PHIL_FONTS, PHIL_LIGHT)


BETWEEN_FONTS = 'headings in Frank Ruhl Libre, body in Miriam Libre 17px line-height 1.6, code in JetBrains Mono'
BETWEEN_LIGHT = 'the meeting of two worlds: warm paper #FAF6EE, sepia ink #2A211B, rose-red #C0545D AND verified teal #1E8A73 used together, dark terminal islands #10161D, binding-thread gold #B08A3E as the seam line, rules #D9CDB8.'
BETWEEN_DARK = 'DARK THEME: background #1A1716, surface #24201E, text #ECE4D8, rose #E07B83, teal #46C9A8, terminal #0A0F14, thread gold #D3AE62.'
BETWEEN_NAV = '"בית", "רשימות", "סדרות", "אודות"'
BETWEEN_HOME = """Desktop home page of the middle mode "בזה וגם מזה" of Yotam Fromm's site: where technology meets philosophy and Judaism (Jewish technology, studying with AI tools, philosophy for technologists). Structure like a developer blog, small: a blog plus series.
OPENING: the title "בזה וגם מזה" large in serif, with the line "איפה שהקוד והטקסט נפגשים" and a thin gold seam line running down the page between a rose margin and a teal margin.
FEATURED SERIES: "יהדוטכנולוגיה" (series) with "חלק n מתוך m" progress shown as stitched marks, the newest part "יהדוטכנולוגיה, חלק 1: למה דווקא עכשיו" (דוגמה) with an abstract image (paper and terminal meeting, no people, no text).
POSTS: a time-ordered list (developer-blog style with dates and small tags, both serif titles and mono tags): "ללמוד גמרא עם סוכן: מה הוא עושה טוב ומה לא" (דוגמה), "סטודנט עם כלי בינה מלאכותית: כללים שעבדו לי" (דוגמה), "פילוסופיה למתכנתים: מה קאנט יכול ללמד על בדיקות" (דוגמה). Each post can show a short code or terminal island beside a quoted verse.
SERIES: a short list of series as entry points.
SUBSCRIBE: "המכתב השבועי של יותם: כל מה שחדש באתר", email, "הרשמה".
""" + c(BETWEEN_NAV, "בית", "בזה וגם מזה", BETWEEN_FONTS, BETWEEN_LIGHT)

SCREENS = [
    ("home-a-light", "v3 · home A · Hold both (light)", HOME_A),
    ("home-b-light", "v3 · home B · Split verse (light)", HOME_B),
    ("dev-a-light", "v3 · developer A · Agent-run hero (light)", DEV_A),
    ("dev-b-light", "v3 · developer B · Workbench IDE (light)", DEV_B),
    ("phil-a-light", "v3 · philosopher A · Newest first (light)", PHIL_A),
    ("phil-b-light", "v3 · philosopher B · Folio (light)", PHIL_B),
    ("article-light", "v3 · article (light)", ARTICLE),
    ("between-light", "v3 · between · home (light)", BETWEEN_HOME),
    ("between-dark", "v3 · between · home (dark)", BETWEEN_HOME.replace(BETWEEN_LIGHT, BETWEEN_DARK)),
    ("home-a-dark", "v3 · home A · Hold both (dark)", HOME_A.replace(HOME_LIGHT, HOME_DARK)),
    ("dev-a-dark", "v3 · developer A (dark)", DEV_A.replace(DEV_LIGHT, DEV_DARK)),
    ("phil-a-dark", "v3 · philosopher A (dark)", PHIL_A.replace(PHIL_LIGHT, PHIL_DARK).replace("rose-red (#C0545D) book-cloth band", "rose (#E07B83) on deep red (#5C1A24) book-cloth band").replace("endpaper-coloured (#F1E6D6) band", "surface-coloured (#271D1A) band")),
]
print(json.dumps([{"id": i, "title": t, "prompt": p} for i, t, p in SCREENS], ensure_ascii=False, indent=1))
