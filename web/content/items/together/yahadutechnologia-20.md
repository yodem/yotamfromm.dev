---
mode: "together"
type: "post"
title: "יהדוטכנולוגיה #20 – אתר פילוסופיה יהודית"
summary: ""
category: "judaism-and-technology"
series: {"slug":"yahadutechnologia","order":20}
tags: ["פילוסופיה יהודית","אתר","קוד פתוח"]
lang: "he"
status: "published"
publishedAt: "2026-09-18"
source: {"kind":"drive","ref":"1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8","note":"exact Google Drive export (text/markdown) via the connector's download_file_content; LinkedIn series; section: יהדוטכנולוגיה #20 – אתר פילוסופיה יהודית; publishedAt is the Drive doc's last-modified date (2026-09-18), not the post's own date (date-from-drive-modified)"}
sample: false
image: {"src": "/media/yahadutechnologia-20/cover.webp", "alt": "ארון קטלוג קטן מעץ שאחת ממגירותיו פתוחה וכרטיסיה ממוינים, עומד לפני שורה קצרה של כרכי פילוסופיה ישנים", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): יהדוטכנולוגיה #20 – אתר פילוסופיה יהודית\nCentral idea: The author built a website for the school of Jewish thought that answers theological questions rationally, and describes the modern web stack used to make that material accessible.\nShow this one concrete image from the text: a small wooden card-catalogue cabinet with one drawer pulled open, its cards neatly sorted, standing in front of a short row of old philosophy volumes\nWhy this image (the sentence or idea it illustrates): the Gemini proxy analyses every piece of content and catalogues it, so that complex search works\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (together)\nThe meeting of the two.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #FAF6EE, #10161D, #C0545D, #1E8A73, #B08A3E.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

יש זרם מעניין של היהדות ששם את הפילוסופיה כבסיס שלו. כמו שכנראה הבנתם, אני מצאתי בזרם הזה מענה להרבה שאלות שהיו לי, בעיקר תאולוגיות כמו השגחת האל, האם ואיך הוא מתערב במציאות שלנו, חופש בחירה וכו׳. אני מאמין שלכל אחד יש את המקום שלו לשפר את העולם וכרגע הכלי המרכזי שלי זה הפיתוח. אז יצרתי אתר כדי להפיץ את הזרם הזה, יחד עם פרופ׳ מבן גוריון. אם מעניין אתכם לקבל תשובות רציונליות/פילוסופיות בנוגע ליהדות \- אני מזמין אתם לראות את עיקרי הדברים באתר \- [https\://jewish-philosophy.vercel.app/](https://jewish-philosophy.vercel.app/)

קצת טכנולוגיה… כדי להפוך ידע כה מורכב לנגיש, השתמשתי ב:

* **Frontend**: **Next.js 15**, **Tailwind CSS** ו-**shadcn/ui**.  
* **Backend & CMS**: **Strapi 5** עם **Resend** (לשירותי אימייל).

החידוש המרכזי הוא ה-(**Gemini AI Proxy** ([yodem/gemini-proxy](https://github.com/yodem/gemini-proxy) שפיתחתי. בעזרתו אני מנתח אוטומטית כל פיסת תוכן ומקטלג אותה בצורה חכמה ומדויקת. כך אני מאפשר חיפוש מורכב ומדויק

אני מזמין אתכם לחקור את התכנים באתר ולפתח דעה בעצמכם. אם אתם מעוניינים להכיר את הגישה הזו בצורה טובה יותר, **היום בשעה 22:00** נקיים **מפגש זום** (קישור לקבוצת הוואטסאפ עם פרטי הזום נמצא באתר).

כמובן שהקוד פתוח \- https\://github.com/yodem/jewish-philosophy
