# The guide character: style sheet (r6 G21)

Status: written 2026-10-24 for round 6. The site's guide is an original illustrated character, **not Yotam and with no
likeness to him or to any real person** (G19, G21). It replaces every AI image of Yotam: it is each mode's image on
the home stage (the entry links) and it gives the short hints in speech bubbles (`web/src/components/guide/Guide.tsx`).

This file is the single source of the character's prompts. `web/scripts/images/character.mjs` reads the
`## Prompt: <name>` sections below (the fenced `text` block under each heading), sends `shared` followed by the pose's
own block, and records the hash of the exact prompt it sent in `web/src/components/guide/character-manifest.ts`, so a
pose whose prompt changed after it was made can be found. Every pose after `base` is generated with the current
`base.webp` attached as the model reference, which keeps the design on model. Change a prompt here, then regenerate
that pose (`--pose <name> --force`), LOOK at it, and keep it only if it matches this sheet.

## Who it is
- **A small scholar-robot**: an ink-and-circuit sprite that belongs to both of Yotam's worlds, the study and the
  terminal. It is a guide, not a mascot that performs: it points, reads, conducts, and steps aside.
- **No name in the interface.** The site calls it "המדריך" (the guide) only where an accessible name is needed. It has
  no invented biography and says nothing about Yotam that his own material does not say.
- **Never human.** No human face, skin, hair or body; no likeness of any real person.

## Model sheet (what must stay the same in every pose)
| Part | Fixed design |
|---|---|
| Silhouette | One rounded capsule for head and body together, like a softened inkwell bottle, about two heads tall in total; short stubby legs; short rounded arms with mitten hands (a thumb and three stubby fingers); in `base.webp` the mittens came out warm grey, which is now part of the model. |
| Body | Matte cream-paper ceramic, endpaper `#F1E6D6`, with faint paper grain. A thin gold stitched seam of binding thread `#B08A3E` runs down the middle of its front, like a book's spine. |
| Face | A dark rounded-rectangle screen visor, terminal `#10161D`, across the upper front. On it: two large friendly oval eyes and a small curved smile line, both glowing soft teal `#46C9A8`. Nothing else on the screen. |
| Antenna | One antenna on top shaped like a quill-pen nib, binding red `#7A1F2B`, with a small round amber `#F0B45A` light at its tip. |
| Scarf | A short scarf of rose-red book cloth `#C0545D`, its hem stitched in gold thread. |
| Feet | Dark slate `#1B2025` rounded feet. |
| Lines | Clean, even dark sepia `#2A211B` outlines; two flat tones of shading per colour; no glossy highlights. |

## Rendering
- A flat-colour editorial illustration in a printmaking register: risograph texture, visible paper grain, slight ink
  misregistration. Matte. Not a 3D render, not photorealistic, no lens effects. The same family as
  `content/image-style.md`.
- Friendly, curious and calm; humour comes from the situation (the handshake), never from mocking.
- Seen straight on or at a slight three-quarter angle, a legible silhouette at small sizes.

## Never
- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,
  readable code or readable screens. Screens and pages show only abstract lines.
- No humans, no human faces or hands, no likeness of Yotam or of any real person, no brand marks.
- No religious symbols or ritual objects.

## Poses
| File (`web/public/media/character/`) | Used for | Size |
|---|---|---|
| `base.webp` | the model reference, the about-the-guide view | 4:5, 1024 x 1280 at most, ≤ 200 KB |
| `together.webp` | the יחד image on the home stage (`<ModeFigure mode="together"/>`) | 4:5 |
| `developer.webp` | the developer image (r8: the dark slate character with teal circuit traces) | 4:5 |
| `philosopher.webp` | the philosopher image on the home stage | 4:5 |
| `hint-developer.webp` | the hint portrait on developer pages: the dark slate character | 1:1, 512 x 512 |
| `hint-philosopher.webp` | the hint portrait on philosopher pages: the cream character (the former `hint.webp`) | 1:1, 512 x 512 |
| `hint-together.webp` | the hint portrait on together, home-level and shared pages: one character split down its seam, dark slate left, cream right | 1:1, 512 x 512 |

## Prompt: shared
```text
An original illustrated character, a small friendly scholar-robot that is an ink-and-circuit sprite. It is NOT a human and has no human face; it is not a likeness of any real person. Keep exactly this design in every image: one rounded capsule shape for head and body together, like a softened inkwell bottle, about two heads tall; short stubby legs with dark slate (#1B2025) rounded feet; short rounded arms with mitten hands (a thumb and three stubby fingers). The body is matte cream-paper ceramic (#F1E6D6) with faint paper grain, and a thin gold stitched seam of binding thread (#B08A3E) runs down the middle of its front like a book spine. Its face is a dark rounded-rectangle screen visor (#10161D) across the upper front, showing only two large friendly oval eyes and a small curved smile line, both glowing soft teal (#46C9A8). On top, one antenna shaped like a quill-pen nib in deep binding red (#7A1F2B) with a small round amber (#F0B45A) light at its tip. Around its neck a short scarf of rose-red book cloth (#C0545D) with a gold-stitched hem. Style: a flat-colour editorial illustration in a printmaking register, risograph texture, visible paper grain, slight ink misregistration, clean even dark sepia (#2A211B) outlines, two flat tones of shading per colour, matte, not a 3D render, not photorealistic, no lens effects, no glossy highlights. Absolutely no text of any kind anywhere: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks or readable code; screens and pages show only abstract lines. No humans, no human hands, no brand marks, no religious symbols.
```

## Prompt: base
```text
A single reference pose (one image of one character, not a model sheet, no labels or colour swatches): the character stands alone, full body, at a slight three-quarter angle, facing the viewer, one mitten hand raised in a small friendly wave, centred with generous empty space around it. Plain flat warm paper background (#FAF6EE) with only a soft ground shadow under its feet, nothing else in the image. Portrait orientation, 4:5.
```

## Prompt: together
```text
Use the attached image as the exact model reference for the character's design. A funny, epic parody of the famous "epic handshake" meme, made by two versions of this same character. On the left stands the developer version: the same character but its body is dark slate (#1B2025) ceramic with thin glowing teal (#46C9A8) circuit traces, in front of a dark terminal-blue background (#10161D) with abstract glowing panel shapes and a few tiny indigo (#8E8EF5) agent sparks. On the right stands the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), in front of a warm sepia paper background (#FAF6EE) with drifting blank book pages and a hint of binding red (#7A1F2B). In the exact centre of the image their two arms have become absurdly huge, muscular, heroic forearms (still made of the characters' own materials: one slate with teal circuits, one cream ceramic), meeting in the meme's dramatic clasp: forearms raised and crossing at the elbows, mitten hands gripping each other thumb over thumb, with a burst of gold binding-thread (#B08A3E) sparks where the hands meet. Both characters look at each other with determined, comically serious eyes on their screen visors. The two backgrounds meet in a soft seam behind the clasp. Recognisable as the meme, funny and kind. Portrait orientation, 4:5.
```

## Prompt: developer
```text
Use the attached image as the exact model reference for the character's body shape, visor, antenna and scarf, but this is the DEVELOPER version: its capsule body is dark slate ceramic (#1B2025) instead of cream, with thin glowing teal (#46C9A8) circuit traces running across the body and arms, and the gold stitched seam down the front stays. Same visor, same quill-nib antenna with the amber tip, same rose-red scarf. The character works with agents and terminals: it stands on a small workbench, both arms raised like an orchestra conductor, directing work. Around it float four or five dark terminal panels (#10161D, rounded corners) showing only abstract lines of light, never readable text, and a small swarm of tiny round agent drones (little spheres with one teal eye) flies out from it on thin indigo (#4D4DC4) light trails toward the panels; a few amber (#F0B45A) prompt sparks. Its visor eyes are focused and happy. Light workbench paper background (#F5F6F2) so the dark body stands out, calm and organised, no lone acid-green glow. Portrait orientation, 4:5.
```

## Prompt: philosopher
```text
Use the attached image as the exact model reference for the character's design. The character reads and thinks among books: it sits on top of a tall stack of old cloth-bound books with blank spines, holding a large open book in both mitten hands, its visor eyes half-closed in thought, a few closed books floating gently around it. Warm lamp light from one side. The palette is committed: rose-red (#C0545D) and deep binding red (#7A1F2B) book cloth own a large part of the image, with warm endpaper (#F1E6D6) and paper (#FAF6EE) grounds and one gold binding-thread (#B08A3E) accent. The open pages show only abstract lines, never readable text. No religious symbols or ritual objects. Portrait orientation, 4:5.
```

## Prompt: hint-philosopher
```text
Use the attached image as the exact model reference for the character's design. A small helpful pose for a speech-bubble hint: the character seen from the waist up, leaning in slightly and pointing with one mitten hand toward the left edge of the image, its other hand raised beside its visor as if sharing a tip, eyes bright. Plain flat warm paper background (#FAF6EE), nothing else in the image, the character centred and filling most of the square so it reads well inside a small circle. Square, 1:1.
```

## Prompt: hint-developer
```text
Use the attached image as the exact model reference for the character's body shape, visor, antenna and scarf, but this is the DEVELOPER version: its capsule body is dark slate ceramic (#1B2025) instead of cream, with thin glowing teal (#46C9A8) circuit traces across the body and arms. A small helpful pose for a speech-bubble hint: the character seen from the waist up, leaning in slightly and pointing with one mitten hand toward the left edge of the image, its other hand raised beside its visor as if sharing a tip, eyes bright. Plain flat warm paper background (#FAF6EE), nothing else in the image, the character centred and filling most of the square so it reads well inside a small circle. Square, 1:1.
```

## Prompt: hint-together
```text
Use the attached image as the exact model reference for the character's body shape, visor, antenna and scarf, but this is the TOGETHER version: ONE single character whose body is split exactly down its middle seam. Its left half (the viewer's left) is dark slate ceramic (#1B2025) with thin glowing teal (#46C9A8) circuit traces; its right half (the viewer's right) is the cream paper ceramic (#F1E6D6) with faint paper grain. The gold stitched seam runs down the split. The visor, quill-nib antenna and scarf stay as in the reference. A small helpful pose for a speech-bubble hint: the character seen from the waist up, leaning in slightly and pointing with its cream-side mitten hand toward the right edge of the image (toward a small stack of books), its other hand raised beside its visor as if sharing a tip, eyes bright. Plain flat warm paper background (#FAF6EE), nothing else in the image, the character centred and filling most of the square so it reads well inside a small circle. Square, 1:1.
```

## Prompt: hero-wide
```text
Use the attached image as the exact model reference for the character's design. A calm, wide establishing scene with two versions of this same character side by side at one long wooden desk that runs across the whole image. On the left half sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, working happily on a few floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks. On the right half sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other, joining the two halves. The left background is a soft dark terminal blue, the right a warm sepia paper; they blend gently in the middle. Plenty of calm empty space above the characters. Landscape orientation, 16:9.
```

## Prompt: hero-tall
```text
Use the attached image as the exact model reference for the character's design. The phone version of the site's wide hero: the same calm scene composed for a tall portrait screen. Two versions of this same character sit close together, side by side, at one short wooden desk across the lower part of the image. On the left sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with two or three small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition for a phone screen: the characters sit low; the tips of their antennae are no higher than the middle of the image, the desk top is at about three quarters of the height, and a short strip of floor with a rug is below it. The whole upper half is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks, no shelves, panels or plants there; both characters sit entirely inside the central 80% of the width, nothing important near the left or right edge. Portrait orientation, 1:2, tall.
```

## Prompt: hero-sm
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a large phone or small tablet held upright. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with two small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: the characters fill most of the width but sit low; the tips of their antennae are no higher than 45% of the height from the top, and the desk top is at about 72% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front and floor, about a fifth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 85% of the width, nothing important cut by any edge. Portrait orientation, 2:3.
```

## Prompt: hero-md
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a tablet held upright, like an iPad in portrait. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with two or three small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: the characters sit low; the tips of their antennae are no higher than 40% of the height from the top, and the desk top is at about 72% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front and floor, about a fifth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 85% of the width, nothing important cut by any edge. Portrait orientation, 3:4.
```

## Prompt: hero-lg
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a tablet held sideways or a small laptop screen. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with three small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: the two characters sit a little apart, each in its own half, low in the frame; the tips of their antennae are no higher than 38% of the height from the top, and the desk top is at about 74% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front and floor, about a sixth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 80% of the width, nothing important cut by any edge. Landscape orientation, 4:3.
```

## Prompt: hero-xl
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a wide desktop monitor. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version: the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with three or four small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: the two characters are small in the frame and sit apart, one in each half, with the long desk running across the whole width; each character, antenna included, is less than 40% of the image height tall. The amber tips of their antennae sit at 42% of the height from the top, so the whole upper 40% of the image is empty background; the desk top is at about 78% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front, about a fifth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 70% of the width, nothing important cut by any edge. Landscape orientation, 16:10, wide.
```

## Prompt: hero-pano
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a very wide, short screen: a widescreen monitor or a phone held sideways. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version, with NO scarf (only the philosopher wears a scarf): the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with three or four small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: a low, wide strip scene. Everything (the desk, both characters, the laptop, the panels, the book and the lamp) is in the BOTTOM HALF of the image only. The characters are small: each one, antenna included, is about a third of the image height. The top half of the image is a plain, empty wall with nothing on it at all; the antenna tips are just below the middle line. The desk top is at about 82% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front, about a sixth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 60% of the width, nothing important cut by any edge. Panoramic landscape orientation, 2:1, very wide.
```

## Prompt: hero-pano-short
```text
Use the attached image as the exact model reference for the character's design. The site's hero scene composed for a very wide, short screen: a widescreen monitor or a phone held sideways. Two versions of this same character sit side by side at one wooden desk across the lower part of the image. On the left sits the developer version, with NO scarf (only the philosopher wears a scarf): the same character with a dark slate (#1B2025) ceramic body and thin glowing teal (#46C9A8) circuit traces, typing happily on a small laptop, with three or four small floating dark terminal panels (#10161D) with abstract teal line shapes (no readable text) and a few tiny indigo (#8E8EF5) agent sparks beside it. On the right sits the philosopher version: the same character in its cream body (#F1E6D6) with its rose-red book-cloth scarf (#C0545D), reading a large open book, with a short stack of red-and-gold bound books (#7A1F2B) and a brass desk lamp. The two characters turn slightly toward each other and smile, as colleagues sharing one desk. A thin gold binding thread (#B08A3E) runs along the desk edge from one side to the other. The background is a soft dark terminal blue on the left and a warm sepia paper on the right, blending gently in the middle. Composition: a low, wide strip scene. Everything (the desk, both characters, the laptop, the panels, the book and the lamp) is in the BOTTOM HALF of the image only. The characters are small: each one, antenna included, is about a third of the image height. The top half of the image is a plain, empty wall with nothing on it at all; the antenna tips are just below the middle line. The desk top is at about 82% of the height. The upper part above the antennae is calm, empty background where a headline will sit, with only the faint lamp light and one or two tiny sparks: no shelves, panels, plants or window frames there. Below the desk top there is a plain strip of desk front, about a sixth of the height, where a line of text will sit; keep it calm. The whole scene is fully visible: both characters, the laptop, the book and the lamp sit entirely inside the central 60% of the width, nothing important cut by any edge. Panoramic landscape orientation, 2:1, very wide.
```

## Prompt: home-404
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the base character: cream-paper ceramic body, rose-red scarf, on a plain warm paper background (#FAF6EE). Props: a few loose blank paper scraps and one small brass desk lamp. CONFUSED. The character stands in the middle of the frame, one mitten hand scratching the side of its head near the antenna, the other palm turned up, its visor eyes showing a puzzled slant; two or three abstract question-mark shapes made of plain curved lines float above it (shapes only, no letters or digits). Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: home-403
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the base character: cream-paper ceramic body, rose-red scarf, on a plain warm paper background (#FAF6EE). Props: a few loose blank paper scraps and one small brass desk lamp. BLOCKING THE WAY. The character stands in a doorway, both arms spread wide to fill it, or holds a closed gate shut with both mittens, feet planted, its visor eyes calm and firm but kind, not angry. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: home-500
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the base character: cream-paper ceramic body, rose-red scarf, on a plain warm paper background (#FAF6EE). Props: a few loose blank paper scraps and one small brass desk lamp. SICK. The character is wrapped in a blanket over its scarf area, a thermometer sticking out of one side of its visor smile line, a tissue in one mitten, its antenna light dim and drooping, its visor eyes tired and watery, a faint grey rain cloud of plain lines above it. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: developer-404
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the DEVELOPER version: dark slate ceramic body (#1B2025) with thin glowing teal (#46C9A8) circuit traces, NO scarf, on a light workbench paper background (#F5F6F2). Props: a small laptop and one or two dark terminal panels (#10161D) showing only abstract lines of light, never readable text, and a few tiny indigo (#8E8EF5) agent sparks. CONFUSED. The character stands in the middle of the frame, one mitten hand scratching the side of its head near the antenna, the other palm turned up, its visor eyes showing a puzzled slant; two or three abstract question-mark shapes made of plain curved lines float above it (shapes only, no letters or digits). Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: developer-403
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the DEVELOPER version: dark slate ceramic body (#1B2025) with thin glowing teal (#46C9A8) circuit traces, NO scarf, on a light workbench paper background (#F5F6F2). Props: a small laptop and one or two dark terminal panels (#10161D) showing only abstract lines of light, never readable text, and a few tiny indigo (#8E8EF5) agent sparks. BLOCKING THE WAY. The character stands in a doorway, both arms spread wide to fill it, or holds a closed gate shut with both mittens, feet planted, its visor eyes calm and firm but kind, not angry. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: developer-500
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the DEVELOPER version: dark slate ceramic body (#1B2025) with thin glowing teal (#46C9A8) circuit traces, NO scarf, on a light workbench paper background (#F5F6F2). Props: a small laptop and one or two dark terminal panels (#10161D) showing only abstract lines of light, never readable text, and a few tiny indigo (#8E8EF5) agent sparks. SICK. The character is wrapped in a blanket over its scarf area, a thermometer sticking out of one side of its visor smile line, a tissue in one mitten, its antenna light dim and drooping, its visor eyes tired and watery, a faint grey rain cloud of plain lines above it. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: philosopher-404
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the PHILOSOPHER version: cream-paper ceramic body with its rose-red book-cloth scarf (#C0545D), on a warm sepia paper background (#FAF6EE) with deep binding red (#7A1F2B) and gold (#B08A3E) accents. Props: a few cloth-bound books with blank spines and Diogenes' old brass lantern. CONFUSED. The character stands in the middle of the frame, one mitten hand scratching the side of its head near the antenna, the other palm turned up, its visor eyes showing a puzzled slant; two or three abstract question-mark shapes made of plain curved lines float above it (shapes only, no letters or digits). Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: philosopher-403
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the PHILOSOPHER version: cream-paper ceramic body with its rose-red book-cloth scarf (#C0545D), on a warm sepia paper background (#FAF6EE) with deep binding red (#7A1F2B) and gold (#B08A3E) accents. Props: a few cloth-bound books with blank spines and Diogenes' old brass lantern. BLOCKING THE WAY. The character stands in a doorway, both arms spread wide to fill it, or holds a closed gate shut with both mittens, feet planted, its visor eyes calm and firm but kind, not angry. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: philosopher-500
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the PHILOSOPHER version: cream-paper ceramic body with its rose-red book-cloth scarf (#C0545D), on a warm sepia paper background (#FAF6EE) with deep binding red (#7A1F2B) and gold (#B08A3E) accents. Props: a few cloth-bound books with blank spines and Diogenes' old brass lantern. SICK. The character is wrapped in a blanket over its scarf area, a thermometer sticking out of one side of its visor smile line, a tissue in one mitten, its antenna light dim and drooping, its visor eyes tired and watery, a faint grey rain cloud of plain lines above it. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: together-404
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the TOGETHER version: one character split down its gold seam, dark slate with teal circuit traces on the left half and cream with the rose-red scarf on the right half, on a background that blends dark terminal blue (#10161D) on the left into warm paper (#FAF6EE) on the right. Props: a mix of both worlds, a small laptop with an abstract terminal panel on one side and a stack of blank-spined books on the other. CONFUSED. The character stands in the middle of the frame, one mitten hand scratching the side of its head near the antenna, the other palm turned up, its visor eyes showing a puzzled slant; two or three abstract question-mark shapes made of plain curved lines float above it (shapes only, no letters or digits). Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: together-403
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the TOGETHER version: one character split down its gold seam, dark slate with teal circuit traces on the left half and cream with the rose-red scarf on the right half, on a background that blends dark terminal blue (#10161D) on the left into warm paper (#FAF6EE) on the right. Props: a mix of both worlds, a small laptop with an abstract terminal panel on one side and a stack of blank-spined books on the other. BLOCKING THE WAY. The character stands in a doorway, both arms spread wide to fill it, or holds a closed gate shut with both mittens, feet planted, its visor eyes calm and firm but kind, not angry. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: together-500
```text
Use the attached image as the exact model reference for the character's design. An error-page pose of the TOGETHER version: one character split down its gold seam, dark slate with teal circuit traces on the left half and cream with the rose-red scarf on the right half, on a background that blends dark terminal blue (#10161D) on the left into warm paper (#FAF6EE) on the right. Props: a mix of both worlds, a small laptop with an abstract terminal panel on one side and a stack of blank-spined books on the other. SICK. The character is wrapped in a blanket over its scarf area, a thermometer sticking out of one side of its visor smile line, a tissue in one mitten, its antenna light dim and drooping, its visor eyes tired and watery, a faint grey rain cloud of plain lines above it. Plain flat background as described, soft ground shadow under its feet. No text of any kind. Portrait orientation, 4:5.
```

## Prompt: admin-403
```text
Use the attached image as the exact model reference for the character's design. The admin's 403 pose: the base character (cream-paper ceramic body, rose-red scarf) standing in a plain doorway and blocking it with both arms spread wide, feet planted, visor eyes calm, firm and kind, not angry; a little polite and a little playful. Restrained palette: a flat neutral light grey background (#F7F7F6) with one calm blue (#2F5FB3) door frame and nothing else, a plain soft ground shadow, no props. No text of any kind. Portrait orientation, 4:5.
```
