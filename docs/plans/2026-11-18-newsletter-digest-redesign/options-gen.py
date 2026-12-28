# Throwaway generator for three digest email prototypes (A, B, C). Inline styles only, table layout.
import os

OUT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://yotamfromm.dev"

# ---- type stacks (site fonts first, then fallbacks that look intentional in Gmail) ----
DISP = "'Frank Ruhl Libre','David Libre','Times New Roman',Georgia,serif"
SERIF = "'Noto Serif Hebrew','Frank Ruhl Libre','David Libre','Times New Roman',Georgia,serif"
SANS = "'Miriam Libre',Arial,Helvetica,sans-serif"
EN = "'Public Sans',Arial,Helvetica,sans-serif"
ENSERIF = "'Frank Ruhl Libre',Georgia,'Times New Roman',serif"
MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace"

# ---- DESIGN.md colours only ----
PAPER = "#FAF6EE"; RAISED = "#FFFDF9"; SURFACE = "#F4ECE1"; SOFTP = "#F1E6D6"
INK = "#2A211B"; MUTED = "#6B5A4C"; LINE = "#D9CDB8"
ROSE = "#AC3F48"; DEEP = "#7A1F2B"; PHSOFT = "#F4E1DF"; THREAD = "#9C7A33"; GOLD = "#D3AE62"
TEAL = "#176E5B"; MINT = "#E3EEE8"; DEVSOFT = "#E6F1EC"; DEVBG = "#F5F6F2"; DEVINK = "#141A20"; DEVMUTED = "#4C5864"; DEVLINE = "#D5DBD8"
TERM = "#10161D"; TBAR = "#18212B"; TINK = "#E3EAF0"; TMUTED = "#9AA9B6"; TLINE = "#26313C"
TOK = "#46C9A8"; TPROMPT = "#F0B45A"; TDEL = "#F2A0A6"

INTRO = "אני יותם פרום, מהנדס <bdi>Full Stack</bdi> בספריא ולומד מחשבת ישראל ופילוסופיה בבר-אילן. כאן אני כותב על פילוסופיה, טכנולוגיה ומה שביניהם, ובונה כלים לסוכנים."
DATE = "18 בנובמבר 2026"
TITLE = "מה התפרסם השבוע"

MODES = [
    dict(key="philosopher", name="פילוסוף", sub="מחשבת ישראל ופילוסופיה", en=False,
         all_label="לכל הפוסטים בפילוסוף", all_url=f"{SITE}/philosopher/",
         items=[
             dict(t="למה אנחנו שונאים את עשו?", u=f"{SITE}/philosopher/posts/toldot-why-we-hate-esau/",
                  s="המקרא אינו קובע שעשו רשע. מתי ולמה הפך לעשו הרשע? מעבר לפי סדר הזמנים, מן הנביאים וספר היובלים דרך חז״ל ורומא ועד רש״י, לצד הקולות שלא קיבלו את הדימוי.",
                  img=f"{SITE}/media/toldot-why-we-hate-esau/cover.webp",
                  alt="סיר חרס עם נזיד עדשים אדום על אש קטנה של אבנים בפתח אוהל, ולידו על הקרקע קשת ואשפה של צייד",
                  rt="12 דקות קריאה"),
             dict(t="בין ראש חודש לפלאפי בירד", u=f"{SITE}/philosopher/posts/rosh-chodesh-flappy-bird/", s=""),
             dict(t="רבקה בבאר: חסד קטן שבנה עם", u=f"{SITE}/philosopher/posts/chayei-sarah-rivka-chesed/",
                  s="מעשה חסד קטן ליד הבאר, בלי שום חובה, שממנו נבנה עם: הסימן של אליעזר בעיני המפרשים, הגדרת החסד של הרמב״ם, והחסד כבסיס לחברה."),
         ]),
    dict(key="together", name="יחד", sub="טכנולוגיה ומחשבה יהודית נפגשות", en=False,
         all_label="לכל הפוסטים ביחד", all_url=f"{SITE}/together/",
         items=[
             dict(t="קאנט בשירים: איך הפכתי את הספרים של קאנט לאלבומים", u=f"{SITE}/together/posts/kant-songs-gadfly-chorus/",
                  s="איך הפכתי את הספרים של קאנט לשלושים שירים ולסרטוני מילים בשם <bdi>The Gadfly Chorus</bdi>: ניהול מידע ב־<bdi>Trove</bdi>, מחקר מקדים ופיילוט, הרצה מלאה ב־<bdi>Flow Music</bdi>, הפצה ב־<bdi>RouteNote</bdi> וביוטיוב, ומה למדתי מהטעות שעשיתי בדרך.",
                  img=f"{SITE}/media/kant-songs-gadfly-chorus/cover.webp",
                  alt="ספר ישן פתוח ועליו דף מילים של שיר, וקו דק אחד מחבר שורה בדף לשורה בעמוד הספר",
                  rt="4 דקות קריאה"),
             dict(t="המחיר האמיתי של וייב קודינג", u=f"{SITE}/together/posts/vibe-coding-real-price/",
                  s="וייב קודינג עולה לנו יותר ממה שאנחנו חושבים: לא רק כסף, אבטחה ותחזוקה, אלא בעיקר קשב, ודרכו חברויות, משפחה וזמן. על הרגל, ענווה ודרך האמצע, מאריסטו ועד חז״ל."),
         ]),
    dict(key="developer", name="Developer", sub="Tools for AI agents", en=True,
         all_label="All Developer posts", all_url=f"{SITE}/developer/",
         items=[
             dict(t="Planning in Claude: the approaches, and the trial I am running", u=f"{SITE}/developer/blog/planning-in-claude-code/",
                  s="How people plan before an agent builds: the planning built into Claude Code, Superpowers, spec kits, interview skills, five custom methods, and the planning I am trying in my /drive skill, with the trial that will judge it.",
                  img=f"{SITE}/media/planning-in-claude-code/cover.webp",
                  alt="An architectural plan sheet lies flat on a work table, a magnifying glass rests over one corner, and a red pencil has circled a gap in one drawn wall line",
                  rt="9 min read", slug="planning-in-claude-code"),
             dict(t="A code-review book for agents: how I built it, and why it needs upkeep", u=f"{SITE}/developer/blog/code-review-book-for-agents/",
                  s="I mined six months of my team's PR reviews into a rulebook for coding agents, with a PR count behind every rule. It helps me write and review code, I can't prove it cut review comments, and it only stays useful if someone maintains it."),
             dict(t="Making my Google AI Pro allowances do real work", u=f"{SITE}/developer/blog/google-ai-pro-hub/",
                  s="How do I use every tool and every allowance my Google AI Pro subscription gives me each month, without spending more money or much more of my own time? The method I settled on, and the small CLI, ledger and scheduled Claude runs I built to carry it out."),
         ]),
]
PH, TG, DV = MODES
PREHEADER = "למה אנחנו שונאים את עשו? · קאנט בשירים: איך הפכתי את הספרים של קאנט לאלבומים · Planning in Claude: the approaches, and the trial I am running"


def d(m):
    """direction attrs for a cell/table: Hebrew rtl or English ltr."""
    if m and m.get("en"):
        return 'dir="ltr" lang="en"', "direction:ltr;text-align:left;"
    return 'dir="rtl"', "direction:rtl;text-align:right;"


def T(inner, extra="", attrs=""):
    """full-width presentation table"""
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {attrs} '
            f'style="width:100%;border-collapse:collapse;{extra}">{inner}</table>')


def button(href, label, bg, fg, border=None, font=SANS, size=15, pad="12px 26px", align="right"):
    b = border or bg
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="{align}" style="border-collapse:separate;">'
            f'<tr><td bgcolor="{bg}" style="background:{bg};border:1.5px solid {b};border-radius:999px;mso-padding-alt:{pad};">'
            f'<a href="{href}" target="_blank" style="display:inline-block;padding:{pad};font-family:{font};font-size:{size}px;'
            f'line-height:1.2;font-weight:700;color:{fg};text-decoration:none;border-radius:999px;">{label}</a></td></tr></table>')


def img(src, alt, w, h, radius=16, extra=""):
    return (f'<img src="{src}" alt="{alt}" width="{w}" height="{h}" '
            f'style="display:block;width:100%;max-width:{w}px;height:auto;border:0;outline:none;border-radius:{radius}px;{extra}">')


def shell(body, bg, title=TITLE):
    return f'''<!doctype html>
<html dir="rtl" lang="he">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>{title}</title>
</head>
<body dir="rtl" style="margin:0;padding:0;background:{bg};direction:rtl;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:{bg};">{PREHEADER}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{bg}" dir="rtl" style="width:100%;border-collapse:collapse;background:{bg};direction:rtl;">
<tr><td align="center" dir="rtl" style="padding:28px 12px 40px;direction:rtl;">
<!--[if mso]><table role="presentation" width="560" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="560" align="center" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;max-width:560px;max-inline-size:560px;margin:0 auto;border-collapse:collapse;direction:rtl;text-align:right;">
{body}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>
'''


def row(cell_html, style="", attrs='dir="rtl"', dstyle="direction:rtl;text-align:right;"):
    return f'<tr><td {attrs} style="{dstyle}{style}">{cell_html}</td></tr>'


def footer(color_muted=MUTED, line=LINE, link=DEEP):
    return row(
        f'<p style="margin:0 0 6px;font-family:{SANS};font-size:13px;line-height:1.6;color:{color_muted};">קיבלתם את המייל כי נרשמתם לניוזלטר של יותם פרום.</p>'
        f'<p style="margin:0;font-family:{SANS};font-size:13px;line-height:1.6;"><a href="{SITE}/#unsubscribe" target="_blank" style="color:{link};text-decoration:underline;">להסרה מהרשימה</a></p>',
        style=f"padding:28px 8px 0;border-top:1px solid {line};")


def section_link(m, color, font=None, size=15):
    a, s = d(m)
    f = font or (EN if m["en"] else SANS)
    return (f'<p {a} style="margin:0;{s}font-family:{f};font-size:{size}px;font-weight:700;">'
            f'<a href="{m["all_url"]}" target="_blank" style="color:{color};text-decoration:none;">{m["all_label"]}</a></p>')


def compact_row(m, it, title_color, text_color, muted, line, btn_bg, btn_fg, btn_border, title_font, title_size=20, pad="18px 0", label=None, num=None, num_color=None):
    """a remaining item: title + summary, and a real pill button on the opposite side."""
    a, s = d(m)
    en = m["en"]
    body_font = EN if en else SANS
    lab = label or ("Read the post" if en else "לקריאה")
    side = "left" if not en else "right"
    num_html = ""
    if num is not None:
        num_html = (f'<td width="44" valign="top" {a} style="{s}width:44px;padding-top:2px;font-family:{DISP if not en else EN};'
                    f'font-size:26px;line-height:1;font-weight:700;color:{num_color};">{num}</td>')
    summ = (f'<p {a} style="margin:6px 0 0;{s}font-family:{body_font};font-size:15px;line-height:1.6;color:{muted};">{it["s"]}</p>' if it["s"] else "")
    text = (f'<td valign="top" {a} style="{s}">'
            f'<p {a} style="margin:0;{s}"><a href="{it["u"]}" target="_blank" style="font-family:{title_font};font-size:{title_size}px;line-height:1.3;font-weight:700;color:{title_color};text-decoration:none;">{it["t"]}</a></p>'
            f'{summ}'
            f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td {a} style="{s}padding-top:12px;">'
            f'{button(it["u"], lab, btn_bg, btn_fg, btn_border, font=body_font, size=13, pad="7px 16px", align=side)}</td></tr></table>'
            f'</td>')
    return (f'<tr><td {a} style="{s}padding:{pad};border-bottom:1px solid {line};">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:collapse;{s}"><tr>{num_html}{text}</tr></table>'
            f'</td></tr>')


def meta_button_row(m, it, meta_color, btn, font=None):
    """reading time on one side, the button on the other (R-UX-57)."""
    a, s = d(m)
    f = font or (EN if m["en"] else SANS)
    far = "left" if not m["en"] else "right"
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:collapse;{s}"><tr>'
            f'<td valign="middle" {a} style="{s}font-family:{f};font-size:14px;color:{meta_color};padding-top:18px;">{it["rt"]}</td>'
            f'<td valign="middle" align="{far}" {a} style="{s}text-align:{far};padding-top:18px;">{btn}</td>'
            f'</tr></table>')


# =====================================================================================
# A — "The desk": faithful to the site
# =====================================================================================
def option_a():
    out = []
    # masthead
    out.append(row(
        T(f'<tr><td dir="rtl" style="direction:rtl;text-align:right;font-family:{DISP};font-size:20px;font-weight:700;color:{INK};">'
          f'<a href="{SITE}/" target="_blank" style="color:{INK};text-decoration:none;">יותם פרום</a></td>'
          f'<td dir="rtl" align="left" style="direction:rtl;text-align:left;font-family:{SANS};font-size:13px;color:{MUTED};">{DATE}</td></tr>'),
        style="padding:0 4px 22px;"))
    out.append(row(
        f'<h1 dir="rtl" style="margin:0;direction:rtl;text-align:center;font-family:{DISP};font-size:44px;line-height:1.1;font-weight:700;color:{INK};letter-spacing:-0.5px;">{TITLE}</h1>',
        style="padding:0 4px 22px;text-align:center;"))
    out.append(row(img(f"{SITE}/media/character/hero-wide.webp",
                       "שני רובוטים מדריכים יושבים ליד שולחן עבודה אחד: הכהה מול מחשב נייד ומסכי קוד, הבהיר עם צעיף אדום מעל ספר פתוח",
                       560, 315, radius=22), style="padding:0;"))
    out.append(row(f'<p dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:{SERIF};font-size:18px;line-height:1.75;color:{INK};">{INTRO}</p>',
                   style="padding:24px 8px 40px;"))

    # philosopher: rose band, deep-red edge on the left, dashed gold inner frame, featured inside in white
    it = PH["items"][0]
    feat = (
        f'<h2 dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:{DISP};font-size:38px;line-height:1.1;font-weight:700;color:#FFFFFF;">{PH["name"]}</h2>'
        f'<p dir="rtl" style="margin:8px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:15px;line-height:1.6;color:#FFFFFF;">{PH["sub"]}</p>'
        + T(f'<tr><td height="1" style="height:1px;line-height:1px;font-size:1px;background:{GOLD};" bgcolor="{GOLD}">&nbsp;</td></tr>', extra="margin:20px 0 22px;")
        + f'<a href="{it["u"]}" target="_blank" style="text-decoration:none;">{img(it["img"], it["alt"], 476, 268, radius=16)}</a>'
        f'<p dir="rtl" style="margin:20px 0 0;direction:rtl;text-align:right;"><a href="{it["u"]}" target="_blank" style="font-family:{DISP};font-size:30px;line-height:1.2;font-weight:700;color:#FFFFFF;text-decoration:none;">{it["t"]}</a></p>'
        f'<p dir="rtl" style="margin:10px 0 0;direction:rtl;text-align:right;font-family:{SERIF};font-size:17px;line-height:1.7;color:#FFFFFF;">{it["s"]}</p>'
        + meta_button_row(PH, it, "#FFFFFF", button(it["u"], "להמשך קריאה", DEEP, "#FFFFFF", GOLD, align="left"))
    )
    band = (
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;">'
        f'<tr><td bgcolor="{DEEP}" style="background:{DEEP};border-radius:26px;padding:0 10px 0 0;">'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;">'
        f'<tr><td bgcolor="{ROSE}" dir="rtl" style="background:{ROSE};border-radius:26px 26px 26px 26px;padding:12px;direction:rtl;text-align:right;">'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;">'
        f'<tr><td dir="rtl" style="border:1.5px dashed {GOLD};border-radius:18px;padding:26px 22px 26px;direction:rtl;text-align:right;">{feat}</td></tr>'
        f'</table></td></tr></table></td></tr></table>')
    out.append(row(band))
    rows = "".join(compact_row(PH, x, DEEP, INK, MUTED, LINE, PAPER, DEEP, DEEP, DISP, pad="20px 6px") for x in PH["items"][1:])
    out.append(row(T(rows), style="padding:8px 8px 0;"))
    out.append(row(section_link(PH, ROSE), style="padding:18px 8px 48px;"))

    # together: rose band head + gold thread seam over mint
    it = TG["items"][0]
    head = (f'<h2 dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:{DISP};font-size:38px;line-height:1.1;font-weight:700;color:#FFFFFF;">{TG["name"]}</h2>'
            f'<p dir="rtl" style="margin:8px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:15px;line-height:1.6;color:#FFFFFF;">{TG["sub"]}</p>')
    mint = (f'<a href="{it["u"]}" target="_blank" style="text-decoration:none;">{img(it["img"], it["alt"], 500, 281, radius=16)}</a>'
            f'<p dir="rtl" style="margin:20px 0 0;direction:rtl;text-align:right;"><a href="{it["u"]}" target="_blank" style="font-family:{DISP};font-size:28px;line-height:1.22;font-weight:700;color:{INK};text-decoration:none;">{it["t"]}</a></p>'
            f'<p dir="rtl" style="margin:10px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:16px;line-height:1.7;color:{INK};">{it["s"]}</p>'
            + meta_button_row(TG, it, TEAL, button(it["u"], "לקריאה", ROSE, "#FFFFFF", ROSE, align="left")))
    tband = (
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;">'
        f'<tr><td bgcolor="{ROSE}" dir="rtl" style="background:{ROSE};border-radius:26px 26px 0 0;padding:28px 30px 26px;direction:rtl;text-align:right;">{head}</td></tr>'
        f'<tr><td bgcolor="{MINT}" style="background:{MINT};padding:0;border-top:4px solid {THREAD};">'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="border-top:2px dashed {THREAD};height:6px;line-height:6px;font-size:1px;margin:0;">&nbsp;</td></tr></table></td></tr>'
        f'<tr><td bgcolor="{MINT}" dir="rtl" style="background:{MINT};border-radius:0 0 26px 26px;padding:16px 30px 30px;direction:rtl;text-align:right;">{mint}</td></tr>'
        f'</table>')
    out.append(row(tband))
    rows = "".join(compact_row(TG, x, INK, INK, MUTED, LINE, PAPER, TEAL, TEAL, DISP, pad="20px 6px") for x in TG["items"][1:])
    out.append(row(T(rows), style="padding:8px 8px 0;"))
    out.append(row(section_link(TG, TEAL), style="padding:18px 8px 48px;"))

    # developer: dark terminal band, teal prompt line
    it = DV["items"][0]
    term = (
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="ltr" lang="en" style="width:100%;border-collapse:separate;direction:ltr;text-align:left;">'
        f'<tr><td bgcolor="{TBAR}" dir="ltr" style="background:{TBAR};border-radius:22px 22px 0 0;padding:14px 22px;direction:ltr;text-align:left;font-family:{MONO};font-size:13px;color:{TMUTED};">'
        f'<span style="color:{TDEL};font-size:16px;">&#9679;</span>&nbsp;<span style="color:{TPROMPT};font-size:16px;">&#9679;</span>&nbsp;<span style="color:{TOK};font-size:16px;">&#9679;</span>'
        f'&nbsp;&nbsp;&nbsp;yotamfromm.dev/developer</td></tr>'
        f'<tr><td bgcolor="{TERM}" dir="ltr" style="background:{TERM};border-radius:0 0 22px 22px;padding:26px 28px 30px;direction:ltr;text-align:left;">'
        f'<h2 dir="ltr" style="margin:0;direction:ltr;text-align:left;font-family:{EN};font-size:34px;line-height:1.1;font-weight:800;color:{TINK};letter-spacing:-0.5px;">{DV["name"]}</h2>'
        f'<p dir="ltr" style="margin:10px 0 22px;direction:ltr;text-align:left;font-family:{MONO};font-size:14px;line-height:1.6;color:{TOK};"><span style="color:{TPROMPT};">$</span> {DV["sub"]}</p>'
        f'<a href="{it["u"]}" target="_blank" style="text-decoration:none;">{img(it["img"], it["alt"], 504, 284, radius=12)}</a>'
        f'<p dir="ltr" style="margin:20px 0 0;direction:ltr;text-align:left;"><a href="{it["u"]}" target="_blank" style="font-family:{EN};font-size:25px;line-height:1.25;font-weight:800;color:{TINK};text-decoration:none;">{it["t"]}</a></p>'
        f'<p dir="ltr" style="margin:10px 0 0;direction:ltr;text-align:left;font-family:{EN};font-size:16px;line-height:1.65;color:{TMUTED};">{it["s"]}</p>'
        + meta_button_row(DV, it, TMUTED, button(it["u"], "Read the post", TOK, TERM, TOK, font=EN, align="right"), font=MONO)
        + '</td></tr></table>')
    out.append(row(term, attrs='dir="ltr" lang="en"', dstyle="direction:ltr;text-align:left;"))
    rows = "".join(compact_row(DV, x, DEVINK, DEVINK, DEVMUTED, DEVLINE, DEVBG, TEAL, TEAL, EN, title_size=18, pad="20px 6px") for x in DV["items"][1:])
    out.append(row(T(rows, attrs='dir="ltr" lang="en"'), attrs='dir="ltr" lang="en"', dstyle="direction:ltr;text-align:left;", style="padding:8px 8px 0;"))
    out.append(row(section_link(DV, TEAL), attrs='dir="ltr" lang="en"', dstyle="direction:ltr;text-align:left;", style="padding:18px 8px 48px;"))
    out.append(footer())
    return shell("\n".join(out), PAPER)


# =====================================================================================
# B — "Contents page": literary/editorial
# =====================================================================================
B_COL = {"philosopher": ROSE, "together": THREAD, "developer": TEAL}


def dot(c, size=10):
    return (f'<span style="display:inline-block;width:{size}px;height:{size}px;border-radius:50%;background:{c};'
            f'vertical-align:middle;line-height:{size}px;font-size:1px;">&nbsp;</span>')


def option_b():
    out = []
    n = 0
    numbers = {}
    for m in MODES:
        for x in m["items"]:
            n += 1
            numbers[id(x)] = n
    # masthead: three mode-colour segments, wordmark, issue line
    seg = "".join(f'<td width="56" height="4" bgcolor="{c}" style="width:56px;height:4px;line-height:4px;font-size:1px;background:{c};">&nbsp;</td><td width="6" style="width:6px;font-size:1px;">&nbsp;</td>'
                  for c in (ROSE, THREAD, TEAL))
    out.append(row(f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right" style="border-collapse:collapse;"><tr>{seg}</tr></table>', style="padding:8px 0 22px;"))
    out.append(row(
        f'<p dir="rtl" style="margin:0;direction:rtl;text-align:right;"><a href="{SITE}/" target="_blank" style="font-family:{DISP};font-size:58px;line-height:1;font-weight:700;color:{INK};text-decoration:none;letter-spacing:-1px;">יותם פרום</a></p>'
        f'<p dir="rtl" style="margin:12px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:14px;line-height:1.5;color:{MUTED};">עדכון שבועי, {DATE}</p>',
        style="padding:0 0 30px;"))
    out.append(row(f'<p dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:{SERIF};font-size:19px;line-height:1.8;color:{INK};">{INTRO}</p>',
                   style=f"padding:26px 0 34px;border-top:1px solid {INK};"))

    # contents
    toc = [f'<tr><td dir="rtl" style="direction:rtl;text-align:right;padding:0 0 14px;font-family:{DISP};font-size:26px;line-height:1.2;font-weight:700;color:{INK};">{TITLE}</td></tr>']
    for m in MODES:
        c = B_COL[m["key"]]
        a, s = d(m)
        toc.append(f'<tr><td dir="rtl" style="direction:rtl;text-align:right;padding:18px 0 6px;font-family:{SANS};font-size:14px;font-weight:700;color:{c};">{dot(c)}&nbsp;&nbsp;{m["name"]}</td></tr>')
        for x in m["items"]:
            num = numbers[id(x)]
            tf = ENSERIF if m["en"] else SERIF
            toc.append(
                f'<tr><td {a} style="{s}padding:7px 0;border-bottom:1px solid {LINE};">'
                f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:collapse;{s}"><tr>'
                f'<td width="30" valign="top" {a} style="{s}width:30px;font-family:{DISP};font-size:17px;line-height:1.5;font-weight:700;color:{c};">{num}</td>'
                f'<td valign="top" {a} style="{s}font-family:{tf};font-size:{16 if m["en"] else 17}px;line-height:1.5;">'
                f'<a href="{x["u"]}" target="_blank" style="color:{INK};text-decoration:none;">{x["t"]}</a></td>'
                f'</tr></table></td></tr>')
    out.append(row(T("".join(toc)), style=f"padding:30px 26px 32px;background:{RAISED};border-radius:6px;", attrs='dir="rtl" bgcolor="' + RAISED + '"'))

    # spreads
    for m in MODES:
        c = B_COL[m["key"]]
        a, s = d(m)
        en = m["en"]
        hf = ENSERIF if en else DISP
        bf = EN if en else SERIF
        it = m["items"][0]
        num = numbers[id(it)]
        parts = []
        parts.append(f'<tr><td height="3" bgcolor="{c}" style="height:3px;line-height:3px;font-size:1px;background:{c};">&nbsp;</td></tr>')
        parts.append(f'<tr><td {a} style="{s}padding:18px 0 30px;">'
                     f'<h2 {a} style="margin:0;{s}font-family:{hf};font-size:34px;line-height:1.1;font-weight:700;color:{c};">{m["name"]}</h2>'
                     f'<p {a} style="margin:6px 0 0;{s}font-family:{SANS if not en else EN};font-size:14px;color:{MUTED};">{m["sub"]}</p></td></tr>')
        parts.append(f'<tr><td style="padding:0;"><a href="{it["u"]}" target="_blank" style="text-decoration:none;">{img(it["img"], it["alt"], 560, 315, radius=4)}</a></td></tr>')
        parts.append(
            f'<tr><td {a} style="{s}padding:22px 0 0;">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:collapse;{s}"><tr>'
            f'<td width="56" valign="top" {a} style="{s}width:56px;font-family:{DISP};font-size:52px;line-height:0.95;font-weight:700;color:{c};">{num}</td>'
            f'<td valign="top" {a} style="{s}">'
            f'<p {a} style="margin:0;{s}"><a href="{it["u"]}" target="_blank" style="font-family:{hf};font-size:{29 if en else 32}px;line-height:1.2;font-weight:700;color:{INK};text-decoration:none;">{it["t"]}</a></p>'
            f'<p {a} style="margin:12px 0 0;{s}font-family:{bf};font-size:{16 if en else 18}px;line-height:1.75;color:{INK};">{it["s"]}</p>'
            + meta_button_row(m, it, MUTED, button(it["u"], "Read the post" if en else "לקריאה", RAISED, INK if c == THREAD else c, c, font=EN if en else SANS, align="right" if en else "left"))
            + '</td></tr></table></td></tr>')
        rows = "".join(compact_row(m, x, INK, INK, MUTED, LINE, RAISED, INK if c == THREAD else c, c, hf, title_size=19 if en else 21, pad="22px 0",
                                   num=numbers[id(x)], num_color=c) for x in m["items"][1:])
        parts.append(f'<tr><td style="padding:14px 0 0;border-bottom:1px solid {LINE};">{T(rows, attrs=a)}</td></tr>')
        parts.append(f'<tr><td {a} style="{s}padding:18px 0 0;">{section_link(m, INK if c == THREAD else c)}</td></tr>')
        out.append(row(T("".join(parts), attrs=a), attrs=a, dstyle=s, style="padding:56px 0 0;"))
    out.append(row("", style="padding:40px 0 0;"))
    out.append(footer(link=INK))
    return shell("\n".join(out), PAPER)


# =====================================================================================
# C — "Three doors": character-led
# =====================================================================================
C_TINT = {"philosopher": PHSOFT, "together": MINT, "developer": DEVSOFT}
C_ACC = {"philosopher": DEEP, "together": TEAL, "developer": TEAL}
C_RING = {"philosopher": ROSE, "together": THREAD, "developer": TEAL}


def option_c():
    out = []
    out.append(row(
        T(f'<tr><td dir="rtl" valign="middle" style="direction:rtl;text-align:right;">'
          f'<a href="{SITE}/" target="_blank" style="font-family:{DISP};font-size:20px;font-weight:700;color:{INK};text-decoration:none;">יותם פרום</a></td>'
          f'<td dir="rtl" align="left" valign="middle" style="direction:rtl;text-align:left;font-family:{SANS};font-size:13px;color:{MUTED};">{DATE}</td></tr>'),
        style=f"padding:0 4px 18px;border-bottom:1px solid {LINE};"))
    out.append(row(f'<h1 dir="rtl" style="margin:0;direction:rtl;text-align:right;font-family:{DISP};font-size:42px;line-height:1.1;font-weight:700;color:{INK};letter-spacing:-0.5px;">{TITLE}</h1>'
                   f'<p dir="rtl" style="margin:16px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:17px;line-height:1.75;color:{INK};">{INTRO}</p>',
                   style="padding:30px 4px 30px;"))
    # three doors
    cells = []
    for i, m in enumerate(MODES):
        a, s = d(m)
        tint = C_TINT[m["key"]]
        ring = C_RING[m["key"]]
        gap = f'<td width="10" style="width:10px;font-size:1px;">&nbsp;</td>' if i < 2 else ""
        dark = m["en"]
        door_bg = TERM if dark else tint
        name_c = TOK if dark else C_ACC[m["key"]]
        sub_c = TMUTED if dark else MUTED
        top = f"border-top:4px solid {THREAD};" if m["key"] == "together" else ""
        cells.append(
            f'<td width="33%" valign="top" bgcolor="{door_bg}" {a} style="width:33%;background:{door_bg};{top}border-radius:20px;padding:16px 10px 18px;text-align:center;{"direction:ltr;" if m["en"] else "direction:rtl;"}">'
            f'<a href="#{m["key"]}" style="text-decoration:none;display:block;">'
            f'<img src="{SITE}/media/character/hint-{m["key"]}.webp" alt="" width="84" height="84" style="display:block;margin:0 auto;width:84px;max-width:84px;height:84px;border:3px solid {ring};border-radius:50%;background:{RAISED};">'
            f'<span style="display:block;margin-top:12px;font-family:{EN if m["en"] else DISP};font-size:{19 if m["en"] else 22}px;line-height:1.15;font-weight:{800 if m["en"] else 700};color:{name_c};">{m["name"]}</span>'
            f'<span style="display:block;margin-top:6px;font-family:{EN if m["en"] else SANS};font-size:13px;line-height:1.45;color:{sub_c};">{m["sub"]}</span>'
            f'<span style="display:block;margin-top:8px;font-family:{EN if m["en"] else SANS};font-size:12px;font-weight:700;color:{sub_c};">{len(m["items"])} {"posts" if m["en"] else "פוסטים"}</span>'
            f'</a></td>{gap}')
    out.append(row(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;table-layout:fixed;"><tr>{"".join(cells)}</tr></table>',
                   style="padding:0 0 54px;"))

    for m in MODES:
        a, s = d(m)
        en = m["en"]
        tint = C_TINT[m["key"]]; acc = C_ACC[m["key"]]; ring = C_RING[m["key"]]
        hf = EN if en else DISP
        bf = EN if en else SANS
        it = m["items"][0]
        # opener: character pose beside the title, in the mode tint
        pose = (f'<td width="124" valign="middle" style="width:124px;padding:12px;">'
                f'<img src="{SITE}/media/character/{m["key"]}.webp" alt="" width="112" height="140" style="display:block;width:112px;height:140px;border:3px solid {RAISED};border-radius:16px;"></td>')
        title = (f'<td valign="middle" {a} style="{s}padding:20px 22px;">'
                 f'<a name="{m["key"]}" id="{m["key"]}"></a>'
                 f'<h2 {a} style="margin:0;{s}font-family:{hf};font-size:{32 if en else 36}px;line-height:1.1;font-weight:{800 if en else 700};color:{acc};">{m["name"]}</h2>'
                 f'<p {a} style="margin:8px 0 0;{s}font-family:{bf};font-size:15px;line-height:1.5;color:{INK};">{m["sub"]}</p></td>')
        opener = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:separate;{s}">'
                  f'<tr><td bgcolor="{tint}" style="background:{tint};{"border-top:4px solid " + THREAD + ";" if m["key"] == "together" else ""}border-radius:22px;padding:0;">'
                  f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" {a} style="width:100%;border-collapse:collapse;{s}"><tr>{title}{pose}</tr></table>'
                  f'</td></tr></table>')
        out.append(row(opener, attrs=a, dstyle=s, style="padding:0 0 16px;"))

        if not en:
            # horizontal card: hybrid columns (cover + text), stacks below ~540px without media queries
            cover_col = (f'<div style="display:inline-block;width:100%;max-width:250px;vertical-align:top;">'
                         f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="padding:12px;">'
                         f'<!--[if mso]><a href="{it["u"]}">{img(it["img"], it["alt"], 226, 127, radius=0)}</a><![endif]-->'
                         f'<!--[if !mso]><!--><a href="{it["u"]}" target="_blank" title="{it["alt"]}" style="display:block;text-decoration:none;">'
                         f'<div role="img" aria-label="{it["alt"]}" style="height:270px;border-radius:14px;background-color:{SOFTP};background-image:url({it["img"]});background-size:cover;background-position:center;">&nbsp;</div></a><!--<![endif]-->'
                         f'</td></tr></table></div>')
            text_col = (f'<div dir="rtl" style="display:inline-block;width:100%;max-width:280px;vertical-align:top;direction:rtl;text-align:right;">'
                        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:collapse;direction:rtl;"><tr><td dir="rtl" style="padding:16px 16px 18px;direction:rtl;text-align:right;font-size:16px;">'
                        f'<p dir="rtl" style="margin:0;direction:rtl;text-align:right;"><a href="{it["u"]}" target="_blank" style="font-family:{DISP};font-size:24px;line-height:1.22;font-weight:700;color:{INK};text-decoration:none;">{it["t"]}</a></p>'
                        f'<p dir="rtl" style="margin:10px 0 0;direction:rtl;text-align:right;font-family:{SANS};font-size:15px;line-height:1.65;color:{MUTED};">{it["s"]}</p>'
                        + meta_button_row(m, it, acc, button(it["u"], "לקריאה", ROSE if m["key"] == "philosopher" else TEAL, "#FFFFFF", align="left", size=14, pad="10px 22px"))
                        + '</td></tr></table></div>')
            card = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;border-collapse:separate;direction:rtl;">'
                    f'<tr><td bgcolor="{RAISED}" dir="rtl" style="background:{RAISED};border:1px solid {LINE};border-radius:22px;padding:4px;font-size:0;text-align:center;direction:rtl;">'
                    f'<!--[if mso]><table role="presentation" width="556" cellpadding="0" cellspacing="0" border="0" dir="rtl"><tr><td width="250" valign="top"><![endif]-->'
                    f'{cover_col}<!--[if mso]></td><td width="300" valign="top"><![endif]-->{text_col}<!--[if mso]></td></tr></table><![endif]-->'
                    f'</td></tr></table>')
            out.append(row(card, style="padding:0 0 6px;"))
        else:
            # terminal-window card
            card = (
                f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="ltr" lang="en" style="width:100%;border-collapse:separate;direction:ltr;text-align:left;">'
                f'<tr><td bgcolor="{TBAR}" dir="ltr" style="background:{TBAR};border-radius:16px 16px 0 0;padding:12px 18px;direction:ltr;text-align:left;font-family:{MONO};font-size:12px;line-height:1.5;color:{TMUTED};word-break:break-all;">'
                f'<span style="color:{TDEL};font-size:14px;">&#9679;</span>&nbsp;<span style="color:{TPROMPT};font-size:14px;">&#9679;</span>&nbsp;<span style="color:{TOK};font-size:14px;">&#9679;</span>'
                f'&nbsp;&nbsp; yotamfromm.dev/developer/blog/<wbr>{it["slug"]}</td></tr>'
                f'<tr><td bgcolor="{TERM}" dir="ltr" style="background:{TERM};border-radius:0 0 16px 16px;padding:22px 22px 24px;direction:ltr;text-align:left;">'
                f'<a href="{it["u"]}" target="_blank" style="text-decoration:none;">{img(it["img"], it["alt"], 514, 289, radius=10)}</a>'
                f'<p dir="ltr" style="margin:20px 0 0;direction:ltr;text-align:left;"><a href="{it["u"]}" target="_blank" style="font-family:{EN};font-size:24px;line-height:1.25;font-weight:800;color:{TINK};text-decoration:none;">{it["t"]}</a></p>'
                f'<p dir="ltr" style="margin:10px 0 0;direction:ltr;text-align:left;font-family:{EN};font-size:15px;line-height:1.65;color:{TMUTED};">{it["s"]}</p>'
                + meta_button_row(m, it, TMUTED, button(it["u"], "Read the post", TOK, TERM, TOK, font=EN, align="right", size=14, pad="10px 22px"), font=MONO)
                + '</td></tr></table>')
            out.append(row(card, attrs='dir="ltr" lang="en"', dstyle="direction:ltr;text-align:left;", style="padding:0 0 6px;"))
        rows = "".join(compact_row(m, x, INK if not en else DEVINK, INK, MUTED if not en else DEVMUTED, LINE, RAISED, acc, ring if not en else TEAL, hf,
                                   title_size=18 if en else 20, pad="18px 8px") for x in m["items"][1:])
        out.append(row(T(rows, attrs=a), attrs=a, dstyle=s, style="padding:0;"))
        out.append(row(section_link(m, acc), attrs=a, dstyle=s, style="padding:18px 8px 54px;"))
    out.append(footer())
    return shell("\n".join(out), PAPER)


for name, fn in (("A", option_a), ("B", option_b), ("C", option_c)):
    with open(os.path.join(OUT, f"option-{name}.html"), "w", encoding="utf-8") as f:
        f.write(fn())
print("ok")
