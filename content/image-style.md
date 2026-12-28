# Image style guide (one family, three variants)

Status: provisional, written 2026-10-22 for the overnight run; Yotam approves the image family. The palette comes
from the root `DESIGN.md` (v1). The prompt builder (`web/src/lib/images/prompt.ts`) sends every section below except
the `Variant:` sections, plus the one variant that matches the item's mode. Keep it short: all of it goes into each prompt.

## Family
One visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from
the piece's own text (an object, a place, a gesture of materials), never a generic "technology" or "spirituality"
picture. The image carries a fact about its post; it is not decoration.

## Medium
Flat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink
layers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.

## Composition
- Landscape 16:9 (the site crops to 1600 x 900).
- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.
- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).
- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.

## Palette family
Warm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share
the paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.

## Never appears
- No faces, no people, no figures or silhouettes of people, no hands, no body parts.
- No likeness of Yotam or of any real person.
- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,
  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.
- No brand marks, no product names, no app icons.
- No gradients used as glow, no neon, no lens flare, no glossy 3D.

## Variant: philosopher
The study and the book. Warm paper `#FAF6EE` and endpaper `#F1E6D6`, inked in rose-red `#C0545D` and binding red
`#7A1F2B`, with binding thread gold `#B08A3E` for one small accent line. Sepia `#2A211B` for the darkest marks.
Materials: book cloth, stitched bindings, endpapers, a page of commentary around a central block, a lamp's warmth.
Red owns 30-60% of the image; it is not a cream image with a red dot.

## Variant: developer
The workbench and the terminal. Light workbench paper `#F5F6F2` with one dark terminal panel `#10161D` as a solid
shape. Accents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or
connect, like a diff or a flow. Materials: index cards, wires, a checklist of plain marks, ticks and gates, pipes and
valves. Never near-black with a lone acid-green glow.

## Variant: together
The meeting of the two. Warm paper `#FAF6EE` with a dark terminal island `#10161D`; rose `#C0545D` and verified teal
`#1E8A73` used together in balance, and binding thread gold `#B08A3E` as the seam that joins them (a stitch, a cable,
a bound edge). One object from the old world and one from the new, touching or sewn together.
