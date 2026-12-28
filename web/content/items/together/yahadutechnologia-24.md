---
mode: "together"
type: "post"
title: "יהדוטכנולוגיה #24 – עם (ופלאגין) של לומדים"
summary: ""
category: "ai-and-the-craft"
series: {"slug":"yahadutechnologia","order":24}
tags: ["למידה","פלאגין","Claude Code","תלמוד תורה"]
lang: "he"
status: "published"
publishedAt: "2026-09-18"
source: {"kind":"drive","ref":"1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8","note":"exact Google Drive export (text/markdown) via the connector's download_file_content; LinkedIn series; section: יהדוטכנולוגיה #24 - עם (ופלאגין) של לומדים; publishedAt is the Drive doc's last-modified date (2026-09-18), not the post's own date (date-from-drive-modified)"}
sample: false
image: {"src": "/media/yahadutechnologia-24/cover.webp", "alt": "מניפה מבולגנת של דפי חלונות דפדפן רבים החופפים זה את זה בצד אחד של שולחן, ובצדו השני הם נאספים למחברת לימוד כרוכה ומסודרת ועליה זוג אוזניות", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): יהדוטכנולוגיה #24 – עם (ופלאגין) של לומדים\nCentral idea: The author built learn-toolkit, a plugin that turns the scattered chaos of learning a new technology into a structured pipeline that searches, categorizes and builds a full study package.\nShow this one concrete image from the text: a messy fan of many overlapping loose browser-window sheets on one side of a desk, gathered on the other side into one neat bound study notebook with a pair of headphones on it\nWhy this image (the sentence or idea it illustrates): from forty open tabs to a structured learning package: make your study a fixed practice\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (together)\nThe meeting of the two.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #FAF6EE, #10161D, #C0545D, #1E8A73, #B08A3E.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

כמפתחים, כולנו ידועים איזה סיוט זה ללמוד טכנולוגיה חדשה. זה מתחיל בחיפוש תמים בגוגל (אולי היום כבר ישר בצ׳אט) ונגמר ב-40 טאבים פתוחים, סרטוני יוטיוב ב-1.5x ותחושה שלמרות שקראנו המון – לא באמת הבנו. המידע נמצא בכל מקום, אבל קשה לקבל תמונה טובה.

בדיוק בשביל זה בניתי את **learn-toolkit**, פלאגין שנועד להפוך את תהליך הלמידה למובנה ואקטיבי. הכלי פועל בשלושה שלבים טכניים מדויקים. השלב העוצמתי ביותר הוא /learn-toolkit:learn. זהו Pipeline מלא שמבצע חיפוש מקבילי ב-Tavily וב-Exa למציאת מקורות בנושא. הכלי מבצע דדופליקציה וקטגוריזציה אוטומטית, ואז בונה חבילת למידה שלמה ב-NotebookLM שכוללת פודקאסט, מפת מושגים ומדריך יישום מעשי. המידע מהימן לחלוטין – כל פרט מגיע עם URL מקורי, נשמר במחברת.

לאחר מכן, /learn-toolkit:visualize מייצר תרשימי ארכיטקטורה ו-flowcharts ישירות בתוך ה-CLI, בלי לצאת מהטרמינל ו \- /learn-toolkit:playground (מריץ את הפלאגין של קלודקוד) שיוצר קובץ HTML אינטראקטיבי בדפדפן עם סליידרים וטוגלים, שמאפשר לכם לשחק עם הפרמטרים של הטכנולוגיה ולראות את ההשפעה בזמן אמת.

חז"ל לימדו אותנו בפרקי אבות: "**עֲשֵׂה תּוֹרָתְךָ קֶבַע**" (אבות א, טו). לימוד אמיתי, בין אם הוא תורני ובין אם הוא טכנולוגי, דורש מבנה, סדר ומסגרת – לא אקראיות של טאבים פתוחים. הכלי הזה מתכתב עם "מ"ח הדרכים שהתורה נקנית בהן" (אבות ו, ו): "**שמיעת האוזן**" דרך הפודקאסט האוטומטי, "**בינת הלב**" דרך ה-visualize שנותן את התמונה הגדולה, ו-"**עריכת שפתיים**" דרך ה-playground והיישום המעשי.

כשם שלימוד תורה מעולם לא היה קריאה פסיבית אלא תהליך אקטיבי של שמיעה, הבנה ויישום, כך ראוי שנלמד גם את הקוד שלנו.

מזמין אתכם להתקין (שתי פקודות וזה אצלכם) ולהתחיל ללמוד באמת \- קישור לפלאגין בתגובה הראשונה

\#AI \#LearningTools \#ClaudeCode \#Torah \#OpenSource
