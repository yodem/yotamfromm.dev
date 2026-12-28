---
mode: together
type: post
title: "יהדוטכנולוגיה #31 – המושל האידיאלי של פילון ומנהל הסוכנים"
summary: >-
  המושל האידיאלי של פילון, בחיבורו על יוסף, עובר הכשרה, מתאפק מול תאוות ההמון,
  משנה כיוון לפי המקרה, אוגר לפני הרעב ואומר את האמת. אותם חמישה חלקים, אחד אחד,
  במפעל תוכנה שמנהל סוכנים.
category: judaism-and-technology
series: {"slug":"yahadutechnologia","order":31}
tags:
  - סוכני AI
  - סקירת קוד
  - פילוסופיה יהודית
lang: he
status: published
publishedAt: '2026-12-03'
image:
  src: /media/joseph-ideal-ruler-agent-factory/cover.webp
  alt: 'אלומות חיטה שלא נדושו מוערמות באסם קטן מחימר עם גג קש, ודלת העץ שלו פתוחה'
  prompt: >-
    Make one illustration for an article on a personal website.


    THE PIECE

    Title (for your understanding only; do not write it in the image): המושל
    האידיאלי של פילון ומנהל הסוכנים

    Central idea: Philo's ideal ruler is a manager whose care is for the whole.
    We now manage agents, and the same parts hold: training, self-control,
    adapting to each case, foresight, frankness. When every agent and the whole
    system do well, the ideal state and the ideal factory are the same thing.

    Show this one concrete image from the text: unthreshed wheat sheaves stacked
    inside a small clay granary whose wooden door stands open

    Why this image (the sentence or idea it illustrates): Joseph stores a fifth
    of the crop in local granaries, still in the sheaf, and opens the
    storehouses first when the famine comes (Philo, On Joseph 111-113, 162)


    STYLE GUIDE (shared by every image on the site)

    ## Family

    One visual family for the whole site: quiet, material, made by hand. Every
    image shows one concrete thing taken from

    the piece's own text (an object, a place, a gesture of materials), never a
    generic "technology" or "spirituality"

    picture. The image carries a fact about its post; it is not decoration.


    ## Medium

    Flat-lit still life in a printmaking register: risograph or linocut texture,
    visible paper grain, two or three ink

    layers with slight misregistration. Matte, no gloss, no 3D render look, no
    photo-realism, no lens effects.


    ## Composition

    - Landscape 16:9 (the site crops to 1600 x 900).

    - One subject, placed off centre, with generous empty paper around it; a
    calm, legible silhouette at small sizes.

    - The right-hand third stays quieter than the left (the page is
    right-to-left and the title sits near it).

    - Seen straight on or from slightly above. Simple shapes, few objects, no
    clutter.


    ## Palette family

    Warm paper grounds and deep, committed inks. Each mode below takes its own
    variant of this family; the variants share

    the paper, the grain and the binding thread gold `#B08A3E`, so the three
    modes read as one site.


    ## Never appears

    - No faces, no people, no figures or silhouettes of people, no hands, no
    body parts.

    - No likeness of Yotam or of any real person.

    - No text of any kind: no letters, words, numbers, Hebrew or Latin script,
    logos, signatures, watermarks, captions,
      readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.
    - No brand marks, no product names, no app icons.

    - No gradients used as glow, no neon, no lens flare, no glossy 3D.


    MODE COLOURS (together)

    The meeting of the two.

    Colours (flat ink layers on the paper; they set colour only, never extra
    objects): #FAF6EE, #10161D, #C0545D, #1E8A73, #B08A3E.


    SUBJECT RULE: draw only the concrete image above, recognisably. Do not add a
    terminal or screen panel, a gold or

    binding thread, a stitch or seam, circles, discs or abstract shapes unless
    the concrete image itself names them.


    HARD RULES, AGAIN: no text, letters, numbers or script of any kind; no
    people, no faces, no hands, no likeness of

    anyone; landscape 16:9; one concrete subject on quiet paper.
  provider: codex
source:
  kind: pipeline
  ref: content-runs/joseph-ideal-ruler-agent-factory
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: true
sample: false
updatedAt: '2026-12-04'
---
מה יכול פילוסוף יהודי מאלכסנדריה, שכתב על יוסף לפני כאלפיים שנה, ללמד את מי שמנהל היום צוות של סוכני קוד? פילון האלכסנדרוני כתב סדרה של חיבורים על חייהם של האבות כדמויות מופת. אחרי אברהם, יצחק ויעקב הוא עובר, לפי הסדר כדבריו, אל חייו של האיש העוסק בענייני המדינה, והדמות שבחר לשם כך היא יוסף[^p1]. ארצה לטעון שהחיבור הזה, על יוסף, הוא מדריך לא רע למי שמנהל סוכנים, ואת הטענה אנסח כך. המושל האידיאלי של פילון הוא מנהל שדאגתו נתונה לשלם כולו. היום אנחנו מנהלים סוכנים, ואותם חלקים עומדים בתוקפם: הכשרה, שליטה עצמית, התאמה לכל מקרה, ראיית הנולד וגילוי לב. כשכל סוכן והמערכת כולה פועלים היטב, המדינה האידיאלית והמפעל האידיאלי הם דבר אחד.

אעבור על חמשת החלקים לפי הסדר. לכל חלק אביא את המקום שלו בחיבור של פילון, ולצידו את התאום שלו במפעל תוכנה. את נאום המדינאי במלואו, ואת יוסף האחר של הפירוש האלגורי, שפילון ביקורתי כלפיו, הבאתי ב[פוסט על יוסף כמדינאי העליון של פילון](/philosopher/posts/vayeshev-philo-joseph-statesman/). את הצד של המפעל בפירוט כתבתי באנגלית, ב[מאמר על הליבה של מפעל תוכנה](/developer/blog/software-factory-core-components/).

## הכשרה ושליטה עצמית

יוסף מתחיל את דרכו כרועה צאן, בן שבע עשרה. לפי פילון, מלאכת הרועה מקבילה לעיסוק המדיני, ולכן נהגו המשוררים לכנות את המלכים רועי העם: מי שמיטיב לרעות צאן יהיה כנראה גם מלך מצוין[^p2]. הרעייה היא בעיניו מעין הקדמה לכל שלטון. השלב הבא הוא בית פוטיפר, שם יוסף ממונה על משק הבית, ופילון מסביר שמי שעתיד להיות מדינאי צריך להתאמן קודם בניהול בית אחד, כי הבית הוא עיר בקטן, וניהול הבית הוא מעין מדינה מצומצמת[^p38]. המושל אינו נולד מוכן. הוא עובר הכשרה בהיקפים שהולכים וגדלים, מן העדר אל הבית ומן הבית אל המדינה.

גם סוכן צריך הכשרה לפני שנותנים לו את המדינה. במפעל תוכנה ההכשרה הזאת היא ההזנה בידע: כל סוכן קורא את אותו ידע לפני שהוא מתכנן או בונה. אני ממליץ על מאגר ידע משותף אחד, משום שידע שנמצא במקום אחד מגיע לתכנון, לבנייה ולריוויו באותה צורה ואינו נסחף בין הסוכנים[^t53]. אצלי זה בנוי בשתי שכבות. בכל ריפו יש קובץ AGENTS.md, מפה של עד 60 שורות שהיא נקודת הכניסה של כל סוכן, מכל ספק, ולצידו הדוקומנטציה של הריפו עצמו. ידע שחוצה ריפוז נמצא ב-Trove[^q5].

הסדר של פילון, עדר, בית ומדינה, מקביל בעיניי לסדר של הידע. קודם בא מה שריפו אחד צריך לדעת על עצמו, ורק אחר כך מה שכל הריפוז חולקים. זו קריאה שלי ולא טענה של פילון, אבל ההיגיון אחד: מתאמנים על היחידה הקטנה לפני שמקבלים את השלם.

החלק השני הוא שליטה עצמית. אשת פוטיפר מנסה לפתות את יוסף, והוא מסרב בתוקף, לפי פילון מכוח הטבע המסודר והמתון שנטבע בו מלידה ומהרגל[^p40]. מיד לאחר מכן פילון מכליל: המתינות שייכת לענייני המדינה בדיוק כמו הרעייה וניהול הבית, היא מועילה בכל ענייני החיים ובענייני המדינה יותר מכול[^p54], ואילו מחוסר המתינות באות מרידות ומלחמות[^p57].

אז פילון עובר לאלגוריה, והיא שהופכת את הסיפור לפוליטי. התורה מכנה את פוטיפר ״סְרִיס פַּרְעֹה״ (בראשית לט, א), ופילון מפרש: ההמון שקונה את שירותיו של איש מדיני הוא באמת סריס, כי אין בכוחו להוליד חכמה, ואשתו היא התאווה, שההמון מחזר אחריה כמו שגבר מחזר אחרי אישה[^p58]. התאווה פונה אל המדינאי ודורשת ממנו, בתרגום העברי: ״שכח כל מידותיך, אורחות חייך, הדיבורים והמעשים שבהם התחנכת, ציית לי, שרת אותי, עשה כל אשר להנאתי!״ (על יוסף, סד)[^he].

במפעל תוכנה אני מזהה את התאווה של ההמון עם הרצון במהירות: למרג׳ג׳ עכשיו ולדלג על הטסטים. זו המסגרת שלי ולא של פילון, אבל התשובה לה דומה לשלו, משמעת שנקבעת מראש. אצלי כל מרג׳ מחכה לאישור שלי. הגדרתי סוגים של שינויים בסיכון נמוך שאפשר היה למרג׳ג׳ אוטומטית, שינויים בדוקומנטציה בלבד, בטסטים בלבד ובקוד קטן, וכולם כבויים. שער הדיפלוי דורש ווריפיקציה שעברה ואתר שעונה תקין, וכשמשהו משתבש אחרי הדיפלוי, פקודת הרולבק מודפסת ואינה מורצת[^q15].

## גמישות וראיית הנולד

התורה מספרת שיעקב עשה ליוסף ״כְּתֹנֶת פַּסִּים״ (בראשית לז, ג). פילון קורא בכתונת הצבעונית את המשטר המדיני, שהוא דבר רב גוני ורב צורות[^p32]. המדינאי דומה בעיניו לרב החובל, שאינו מנווט את הספינה תמיד באותה דרך אלא לפי הרוח, ולרופא, שאינו נותן תרופה אחת לכל חולה ומשנה את הטיפול כשהמחלה משתנה. לכן המדינאי הוא בהכרח אדם בעל פנים רבות: אחד בשלום ואחר במלחמה, תקיף מול מתנגדים מעטים ומשכנע מול רבים.

במפעל תוכנה הגמישות הזאת היא ניתוב לפי סוג המשימה. וורקפלו אחד לכל משימה מבזבז זמן על משימות קטנות ובודק פחות מדי שינויים גדולים, ולכן אני ממליץ להציב בתחילת הקו קלסיפייר שנותן לכל סוג דרך משלו[^t54]. ב-/drive, הכלי שבו אני מריץ משימות, הסוג קובע גם את התכנון וגם את ההוכחה. עריכה שאפשר לתאר במשפט אחד צריכה פקודה אחת. תיקון באג צריך טסט שנכשל לפני התיקון ועובר אחריו. מערכת חדשה צריכה תוכנית מלאה והרצה חיה של ההתנהגות[^drive].

את המנהל אני מתאר לעצמי כמשרת וכמושל גם יחד. הצירוף הזה הוא שלי, לא של פילון, אבל הטקסט הקרוב אליו ביותר נמצא באותו מקום: כשיש סכנה, המדינאי לוקח את מקומם של כולם ומטפל בעניין בעצמו לטובת הכלל, וכשמדובר רק בעבודה, הוא נותן לאחרים לשרת אותו כעוזריו[^p34]. במפעל החלוקה דומה. הצעדים המסוכנים, המרג׳, הדיפלוי והרולבק, נשארים אצל המנהל, ושאר העבודה עוברת לסוכנים.

החלק הרביעי הוא ראיית הנולד. אחרי שיוסף פותר את חלומות פרעה, הוא מוסיף עצה: בשנות השובע יש לאגור את העודף, אולי חמישית מן היבול, באסמים בערים ובכפרים שבהם גדל, ולאסוף אותו כשהוא עדיין באלומות, ולביצוע יש למנות איש נבון ומנוסה[^p111]. כשהוא עצמו נכנס לתפקיד, יוסף אוסף חמישית מן התבואה בכל שנה באמצעות פקידיו[^p158]. כשהרעב מגיע, הוא פותח קודם את כל האוצרות, כדי שהעם יראה את המלאי ויתעודד, ואחר כך מוכר את התבואה לכל מי שרוצה לקנות, כשעיניו נשואות תמיד אל העתיד[^p162].

ראיית הנולד במפעל היא מדידת בייסליין לפני שמשנים משהו, כך שכל שינוי מאוחר יותר נמדד מולה. אני מציע שלושה מספרים: דקות לכל פול ריקווסט שמורג׳ג׳, שיעור הריוורטים בתוך שבועיים, ודולרים לכל פול ריקווסט שמורג׳ג׳[^t60]. אצלי הבייסליין הזה הוא עדיין החלטה ולא נתון: רשומה שקובעת לשחזר ארבעה שבועות של היסטוריה, והמספרים עוד לא חושבו[^t115].

אבל ראיית הנולד אינה מדידה אחת. כך אני קורא את פילון: יוסף אוסף חמישית מן התבואה בכל שנה, לא פעם אחת, ובשנות הרעב עיניו נשואות אל העתיד גם בזמן שהוא מחלק. במפעל זה פידבק לופ: כל ריצה נרשמת ביומן, עם השלבים, המודלים, הזמנים וכל פעם שהתערבתי; בסוף כל פיצ׳ר, מערכת חדשה או ריפקטור, רטרו הופך את התיקונים שלי להצעות לשינוי בכללים, בסקילים ובטסטים, והוא לעולם אינו משנה דבר בעצמו: הצעה נכנסת רק אחרי שאישרתי אותה, כדיף רגיל שעובר ריוויו; וכל החלטה נשמרת עם המדד שלה ותאריך לבדיקה חוזרת, וריוויו שבועי קורא אותן ומראה איזו החלטה הפסיקה להשתלם[^loop]. הבייסליין הוא נקודת המוצא של הלופ הזה, ובלעדיו אין מול מה למדוד את השינוי הבא.

כאן יש הבדל שכדאי להשאיר כמו שהוא. אחת מארבע הסיבות שיוסף נותן לאגירה באלומות היא למנוע חישוב מדויק של הכמות, כדי שלב העם לא ייפול מראש[^p113]. המושל של פילון מודד לעצמו ומקפיד על מה שהוא מראה להמון, ואילו במפעל המדידה נועדה בדיוק לעיני המנהל.

## גילוי לב

החלק החמישי הוא גילוי לב, ובו פילון מדבר בקול המדינאי עצמו, בנאום שהוא שם בפיו (על יוסף, §§ 67-78). לתביעת התאווה המדינאי עונה בגלוי: ״לא למדתי להחניף לעם, ולעולם לא אשקוד על כך״ (על יוסף, סז). על מקומו במועצה ובאסיפה הוא אומר: ״אעלה את ההצעות שתהיינה לטובת הציבור, אף אם לא להנאתו״ (על יוסף, עג), ו״אשאיר לאחרים את דברי החונף״ (שם), ומה שהוא מבטיח במקומם הוא ״גילוי־לב מפוכח״ (שם).

את הבחירה בין חנופה לאמת פילון מנסח עוד קודם בדימוי של רופאים וטבחים. הטבחים מכינים רק את מה שנעים, הרופאים את מה שמועיל גם אם אינו נעים, והחוקים, השופטים והיועצים שאינם מחניפים לעם הם הרופאים[^p62]. בנאום המדינאי חוזר לדימוי: ״אין זה מן הראוי כלל, שאני המדינאי, המופקד על כל ענייני העם, אהיה נחות בשיקולי על התועלת מן העוסק באומנות הרפואה״ (על יוסף, עה). והרופא, כשצריך, ״יצרוב וינתח את שליטו ואדוניו, הוא הנתין והמכונה עבד״ (על יוסף, עו).

ריוויואר שמחניף הוא הטבח של המפעל. הכישלון היקר ביותר הוא פול ריקווסט שעובר את כל הטסטים ועדיין שגוי, וצוות ההנדסה של Spotify קורא לזה הטעות החמורה ביותר, משום שהיא שוחקת את האמון באוטומציה[^spotify]. בריוויו של התוכניות שלי יוצאים לדרך שני ריוויוארים שאינם מקבלים דבר מן השיחה, רק את קובץ התוכנית ואת הריפו. האחד בודק את התוכנית מול הקוד, והשני מחפש מה חסר בה. כל אחד עונה על כל סעיף, בממצא או בהסבר למה הסעיף תקין, וההנחיה אומרת להם שהמצאת בעיה גרועה מהחמצה של בעיה אמיתית[^plan].

עם זאת, צריך לומר ביושר מה עוד לא סגור. ריוויואר מאותה משפחת מודלים כמו הבונה נוטה להעדיף את עבודתו של מודל כמותו ומנפח את הציון, ולכן יש מקום לריוויואר ממשפחה אחרת[^t57]. ברירת המחדל שלי היום שונה: ריוויואר מאותה משפחה בקונטקסט נקי, וריוויואר ממשפחה אחרת רק כשהשינוי נוגע באותנטיקציה, בסיקרטים, במיגרציות או במחיקות, או כשהוא משנה 500 שורות ומעלה, ואת ההכרעה תעשה השוואה צד לצד של ארבעה שבועות[^q11]. השאלה פתוחה, והיא נמדדת עכשיו.

לגילוי הלב יש מחיר, ופילון אינו מסתיר אותו. מיד אחרי הנאום הוא מספר שהעם אינו יכול לשאת מדינאי כזה, ותופס ומעניש את מי שמבקש את טובתו כאילו היה אויבו[^p79]. זה בית הסוהר של יוסף.

## המדינה האידיאלית והמפעל האידיאלי

אנחנו המנהלים של הסוכנים שלנו. המושל של פילון מוכשר לפני שהוא מושל, מתאפק מול התאווה של ההמון, משנה כיוון לפי המקרה, אוגר לפני הרעב ואומר את האמת. אלה החלקים שמפעל תוכנה צריך: ידע משותף לפני העבודה, שערים מול הרצון במהירות, דרך נפרדת לכל סוג משימה, מדידה לפני שינוי וריוויוארים שאינם מחניפים. כשכל סוכן עושה את שלו והמערכת כולה עובדת, אין הבדל בין המדינה הטובה של פילון לבין המפעל הטוב.

פילון מסיים את חייו של יוסף במדד הזה. נתיניו צייתו לו בשמחה ומרצונם, ולא מכפייה, והוא היה המנהל הטוב ביותר גם של המחסור וגם של השפע[^p269].

[^p1]: ״Accordingly, proceeding in regular order, I will now describe the life of the man occupied in civil affairs.״ (Philo, De Iosepho, 1). כל הציטוטים באנגלית מתוך תרגומו של C. D. Yonge: https://www.earlyjewishwritings.com/text/philo/book23.html. מספרי הסעיפים לפי מהדורת כהן, כפי שהם מופיעים באתר Perseus: https://scaife.perseus.org/reader/urn:cts:greekLit:tlg0018.tlg021.1st1K-eng1:1
[^p2]: ״for he who is skilful in the business of a shepherd will probably be also a most excellent king״ (Philo, De Iosepho, 2); ״since that is at is were a sort of prelude to any kind of government״ (Philo, De Iosepho, 3).
[^p38]: ״For it was necessary that one who was destined to be a statesman should be previously practised and trained in the management of a single household; for a household is a city on a small and contracted scale״ (Philo, De Iosepho, 38).
[^t53]: ראו את המאמר The core of a software factory באתר: /developer/blog/software-factory-core-components/.
[^q5]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^p40]: ״by reason of the orderly and temperate disposition implanted in him by nature and habit״ (Philo, De Iosepho, 40).
[^p54]: ״for temperance is a beneficial and saving thing for all the affairs of life; and in affairs of state it is most especially so״ (Philo, De Iosepho, §§ 54-55).
[^p57]: ״And of the consequences of intemperance, are domestic seditions, and wars, and evils upon evils in unutterable number.״ (Philo, De Iosepho, 57).
[^p58]: ״for the multitude which purchases the services of a man skilful in affairs of state is truly a eunuch״ (Philo, De Iosepho, §§ 58-60).
[^he]: פילון האלכסנדרוני, כתבים, כרך ב, על יוסף, בעריכת סוזן דניאל־נטף, האקדמיה הלאומית הישראלית למדעים, תשנ״א. הציטוטים מן התרגום העברי מובאים כאן בלי ניקוד.
[^q15]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^p32]: ״For a political constitution is a many-coloured and multiform thing״ (Philo, De Iosepho, §§ 32-34).
[^t54]: ראו את המאמר The core of a software factory באתר: /developer/blog/software-factory-core-components/.
[^drive]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^p34]: ״for the sake of the common advantage he will take the place of every one, and manage the business in hand by himself; in other cases, where it is merely a question of labour he will let others minister to him as his assistants״ (Philo, De Iosepho, 34).
[^p111]: ״that will be perhaps a fifth part, must be stored up in granaries in the cities and villages״ (Philo, De Iosepho, 111); ״And you must appoint a man to superintend all these measures, of great prudence, and great acuteness, and well approved in all matters״ (Philo, De Iosepho, 114). עצתו של יוסף לפרעה כולה (Philo, De Iosepho, §§ 110-115).
[^p158]: ״he collected one-fifth of the produce every year by means of his subordinate officers״ (Philo, De Iosepho, 158).
[^p162]: ״he at first commanded all the treasure-houses to be opened, calculating that he should make the people more cheerful when they had beheld the store that was provided״ (Philo, De Iosepho, 162); ״keeping a constant eye on the future, and seeing what was impending even more clearly than the present״ (Philo, De Iosepho, 162).
[^t60]: ראו את המאמר The core of a software factory באתר: /developer/blog/software-factory-core-components/.
[^t115]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^loop]: ראו את המאמר The core of a software factory באתר: /developer/blog/software-factory-core-components/.
[^p113]: ״thirdly, in order to prevent any exact calculation of the quantity stored up, as, while the crop is in the ear and in the sheaf, it is of uncertain amount and not easily to be described; that so the hearts of the people of the land may not faint beforehand״ (Philo, De Iosepho, 113).
[^p62]: ״the laws which exist among a people and those who govern in accordance with the laws resemble physicians, and so also do those counsellors and judges who have a regard to the common safety and security of the state, and who use no flattery to the people״ (Philo, De Iosepho, §§ 62-63).
[^spotify]: ״The background agent produces a PR that passes CI but is functionally incorrect. This is the most serious error, as it erodes trust in our automation.״ (Spotify Engineering, Feedback loops, part three): https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3
[^plan]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^t57]: ראו את המאמר The core of a software factory באתר: /developer/blog/software-factory-core-components/.
[^q11]: ראו את העמוד How I work באתר: /developer/how-i-work/.
[^p79]: ״but it arrests its well-wisher and friend and punishes him as an enemy״ (Philo, De Iosepho, 79).
[^p269]: ״his subjects all obeyed him cheerfully and voluntarily, rather than from any compulsion״ (Philo, De Iosepho, §§ 269-270); ״being the most excellent manager and administrator both of scarcity and plenty״ (Philo, De Iosepho, §§ 269-270).
