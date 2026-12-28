# /content facebook

Run: `content-runs/$ARGUMENTS/`. Use this for a piece that is already a site item (draft or published). It is not
for drafting the piece itself (`/content draft`) or learning from his edits (`/content revise`).

0. **Read the voice first:** the "Posts-specific" section of the Trove Voice Store
   (`trove --no-session items read cmueh5b770twep80i9ivuhuh9 --pages 1`, section `## Posts-specific`) and
   `voice/<mode>.md`. Where they disagree, `voice/<mode>.md` wins.
1. **Read the piece as it is now:** `web/content/items/<mode>/$ARGUMENTS.md` (his edits included, not `draft.md`),
   plus `meta.json`, `thesis.md` and `quote-results.json`.
2. **Write `content-runs/$ARGUMENTS/facebook.md`:** Hebrew, **2-3 paragraphs**, no headings, no hashtags, no emoji.
   - **Paragraph 1 opens with a hook that catches people** (Yotam, 2026-10-30): a striking claim, a sharp question
     or a surprising detail from the piece, in the first sentence. Never a dull opener such as "פרשת X נפתחת ב…" or
     "בפוסט חדש". No staged objection-question after the hook: not "אבל רגע, … אז איך אפשר להגיד ש…? טוב, לזה
     אגיע" ("i dont like these questions at all", Yotam, 2026-12-15, responsibility-vs-guilt). An objection may
     appear only when it is his own and stated as a claim, as in his "אבל זה דיי מוזר כי אי אפשר לבנות חברה על
     בסיס חסד…" (2026-11-05); never a question the post promises to answer later.
   - **Paragraph 2:** the core of the argument in plain words: the thinkers and their main move, one sentence each.
   - **Paragraph 3:** his position, ending on its sharpest form (a distinction or a paradox from the piece, not a
     summary). Then one short line, in his own voice, that sends readers to the first comment. Never the flat
     "see more on my site" formula. His own example: `כהרגלי בקודש יש הרחבה למעוניינים בתגובה הראשונה.` Vary it;
     keep "בתגובה הראשונה". A parashat-hashavua post ends with `שבת שלום!` on its own line (Yotam, 2026-11-05).
   - **His voice, social register:** `voice/<mode>.md` applies, shortened: no roadmap ("תחילה… לאחר מכן"), no
     section summary, no in-text citations in parentheses. The piece is a "פוסט" (or "מאמר"), never "רשימה".
   - **Plain words over idioms:** a stock phrase from the site piece becomes its plain meaning on Facebook ("מעשה
     אבות סימן לבנים" → "להיות אחת מראשי העם היהודי"; Yotam, 2026-11-05).
   - **Nothing new:** every claim must already be in the piece. Add no fact, example or position.
   - **Quotes:** only a quote that is verified in `quote-results.json`, word for word inside ״…״; otherwise
     paraphrase without quote marks. A translated source (e.g. Philo from English) is always paraphrase.
3. **Check it:** `node web/scripts/content/pipeline.mjs cite-pass content-runs/$ARGUMENTS/facebook.md content-runs/$ARGUMENTS/quote-results.json 0`
   must list no paragraph. If one is listed, rewrite it once as paraphrase.
4. **Show it to Yotam,** or, when `/content social` runs this step, hand the text back to it: it makes the image and
   schedules the post (2026-11-05). The link always goes in the first comment.
5. **Once he approves it, add it to his Drive doc "פוסטים בפייסבוק"**
   (<link to your Google Doc>):
   - Read the `anthropic-skills:google-workspace` skill and its `references/docs.md` before the edit.
   - Newest first: insert at the top of the doc a Heading 1 in bold, `<short Hebrew title> <d.m.yy>` (e.g.
     `פילון ושלושת האורחים 30.10.26`), then the post's paragraphs, then a horizontal rule line, as the existing
     entries are.
   - This needs the **Google Docs** connector (Drive alone cannot edit a file). If it is off, stop and ask Yotam to
     turn it on; never create a second doc.
   - Read the doc again and check the entry is at the top before you report it.

Never: post or schedule from this step (only `/content social` schedules), put the URL in the post body, or use the
word "phil".

## Example (Yotam's own, for chayei-sarah-rivka-chesed, 2026-11-05): the ending

> כלומר זה לא משהו שאפשר לחייב אבל אפשר להגיד שלאורך זמן זה בהחלט תנאי מחייב לא כפוי שלא ניתן שיאכף.
> כהרגלי בקודש יש הרחבה למעוניינים בתגובה הראשונה.
>
> שבת שלום!

The whole post is `content-runs/chayei-sarah-rivka-chesed/facebook.final.md`.

## Example (Yotam's own, for friendship-before-unity, 2026-10-30; its fixed closing line is retired)

> את הבוקר שאחרי הבחירות פתחתי בהודעה מאחד החברים הקרובים שלי: "מי רוצה לחיות עם כל האנשים המטומטמים האלה שמצביעים שוב לאותה ממשלה". ההודעה הזאת פגעה בי, לא בגלל שזה היה משהו חריג, אלא משום שזה לא היה חריג. התקופה האחרונה מלאה באמירות כאלה, לשני הכיוונים. אני מבין את התסכול של מי שהמועמדים שלו לא ״ניצחו״, ואף מעודד אותו: אנחנו אוהבים את המדינה הזאת ולכן נלחמים עליה. אבל יש גבול. מחלוקת פוליטית היא דבר תקין; כשהיא חודרת לחיים האישיים, למשפחה ולשולחן השבת, אדם פרטי מצטמצם לתווית של מחנה, והדבק שמחזיק אותנו אט אט יתפורר.
>
> אריסטו כתב שהידידות היא שמחזיקה את המדינות, ושהמחוקקים מתעניינים בה יותר מאשר בצדק. הוא גם הבחין שהכעס מופנה אל אדם מסוים והזמן מרפא אותו, ואילו השנאה מופנית אל ציבור שלם, והזמן אינו מרפא אותה. בובר תיאר איך ה"אתה" שמולי הופך ל"הוא או היא, סכום תכונות", ולוינס הזכיר שהדרך הטובה לפגוש אדם היא לא לשים לב אפילו לצבע עיניו; ובמקרה שלנו, לא לפתק שהכניס לקלפי. המילואימניקים אמרו את זה בפשטות: כשמסתערים לעבר האויב, אי אפשר לדעת מי הצביע לאיזו מפלגה ועדיין להילחם לצידו בלב שלם.
>
> לכן אני חושב שאחדות היא עניין ביטחוני לא פחות מ״שטח״, ושיש לנו עכשיו הזדמנות לאומית לכונן ממשלת אחדות שתאפשר תיקון חברתי גדול מאי פעם. מחלוקות ביהדות הן דבר מבורך, אם מנהלים אותן נכון ולשם שמיים. כתבתי על כך בהרחבה, עם המקורות, באתר שלי (קישור בתגובה הראשונה)

## Example (Yotam's own, for rosh-chodesh-flappy-bird, 2026-11-10): moves to vary, not rules

The whole post is `content-runs/rosh-chodesh-flappy-bird/facebook.final.md`. Asked whether its moves should become
rules, he answered "nothing strict, it should be varient": treat them as a repertoire, use some, change them from post
to post, and never copy one post's shape onto the next.
- A blunt spoken claim with a wink: "תכלס פלאפי בירד (מי שזוכר מה זה) זה כמו ראש חודש", "(להבדיל כמובן)".
- A personal line: "אמנם לא ממש אהבתי פלאפי בירד אבל משהו בי תמיד התחבר לראש חודש".
- The objection as the common view, stated sharply, instead of a question: "היום אנחנו ממש ציניים…".
- A clipped answer to it at the end of the middle paragraph: "לא קורבנות, הזדמנות אמיתית."
- The ending: a short pointer plus the day's greeting: "הרחבה למטה, חודש טוב!"

## Example (Yotam's own, for responsibility-vs-guilt, 2026-12-15): what he changed

The whole post is `content-runs/responsibility-vs-guilt/facebook.final.md`. His two edits to the draft:
- **No "לכן" opening the last paragraph.** The position stands on its own after the sources; no connective that
  makes it sound like a derived conclusion ("לכן האשמים בטבח הם…" → "האשמים בטבח הם…").
- **The pointer names the article, plainly:** "את המאמר המלא עם המקורות תוכלו לראות בתגובה הראשונה.", not a
  flourish that lists the sources ("את כל המקורות, מאריסטו ועד חז״ל, תמצאו…").
