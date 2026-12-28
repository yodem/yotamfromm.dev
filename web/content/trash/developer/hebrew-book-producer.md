---
mode: developer
type: project
title: hebrew-book-producer
summary: מוביל כתב יד עברי דרך שלבי ההפקה של ספר בישראל.
category: ai-enablement
tags:
  - claude-code
  - plugin
  - hebrew
  - publishing
lang: he
status: draft
hidden: true
publishedAt: '2026-10-22'
comments: false
source:
  kind: manual
  ref: 'PJ p251, PL p55'
  note: 'v1 project, translated to Hebrew; links moved into the body'
image:
  src: /media/hebrew-book-producer/cover.webp
  alt: >-
    ערימת דפי כתב יד בתחילת שורה של ארבע עמדות עבודה, עיפרון עריכה אדום, זכוכית
    מגדלת של מגיה, זכוכית שנייה ומסגרת עימוד, ובסוף השורה ספר כרוך וגמור
  prompt: >-
    Make one illustration for an article on a personal website.


    THE PIECE

    Title (for your understanding only; do not write it in the image):
    hebrew-book-producer

    Central idea: Takes a Hebrew manuscript through the stages of book
    production: appraisal, literary and linguistic editing, two-pass
    proofreading and a typesetting brief.

    Show this one concrete image from the text: a loose stack of manuscript
    sheets at the start of a short row of four small work stations (a red
    editing pencil, a proofreader's loupe, a second loupe, a layout grid frame),
    and a finished cloth-bound book at the end of the row

    Why this image (the sentence or idea it illustrates): the stages are
    assessment, literary and language editing, proofreading in two passes and a
    layout brief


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


    MODE COLOURS (developer)

    Accents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo
    `#4D4DC4` for lines that branch or connect, like a diff or a flow.

    Never near-black with a lone acid-green glow.

    Colours (flat ink layers on the paper; they set colour only, never extra
    objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.


    SUBJECT RULE: draw only the concrete image above, recognisably. Do not add a
    terminal or screen panel, a gold or

    binding thread, a stitch or seam, circles, discs or abstract shapes unless
    the concrete image itself names them.


    HARD RULES, AGAIN: no text, letters, numbers or script of any kind; no
    people, no faces, no hands, no likeness of

    anyone; landscape 16:9; one concrete subject on quiet paper.
  provider: codex
updatedAt: '2026-10-25'
---
השלבים הם הערכה, עריכה ספרותית ולשונית, הגהה בשני מעברים ותדריך עימוד. זהו plugin ל-Claude Code עם skills, agents, hooks ופקודות.

- [קוד](https://github.com/yodem/hebrew-book-producer)
