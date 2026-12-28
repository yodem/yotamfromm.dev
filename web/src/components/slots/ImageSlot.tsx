import { coverUrl } from "@/lib/images/staged";
import type { Item } from "@/lib/schema";

// The item's image, in a 16:9 box whose aspect ratio is reserved (--image-ratio) so nothing shifts when it loads.
// The file comes from coverUrl(): public/media for published covers; in the local draft preview only, a draft's
// staged cover (/preview-media/<slug>/). A missing file shows the placeholder, never a broken image.
// Phase 4 fills item.image (src, alt, prompt, provider). Without one, the box shows a themed placeholder (the
// folio: a text block between two margins, in --line and --mark), hidden from assistive tech.
// `reveal` makes it the article's signature moment: the picture settles in once on first paint (slots.css).
export default function ImageSlot({ item, priority = false, reveal = false, className }: { item: Pick<Item, "image">; priority?: boolean; reveal?: boolean; className?: string }) {
  const src = coverUrl(item.image?.src);
  const img = src && item.image ? { ...item.image, src } : undefined;
  const cls = ["image-slot", className].filter(Boolean).join(" ");
  if (!img)
    return (
      <figure className={cls} data-slot="image" data-empty="true" aria-hidden="true">
        <svg className="image-slot-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" focusable="false">
          <g className="image-slot-lines">
            <path d="M56 22h48M56 30h48M56 38h48M56 46h48M56 54h48M56 62h36" />
            <path d="M18 26h28M18 33h28M18 40h22M114 26h28M114 33h28M114 40h28M114 47h20" />
          </g>
          <path className="image-slot-mark" d="M56 46h48" />
        </svg>
      </figure>
    );
  return (
    <figure className={cls} data-slot="image" data-reveal={reveal ? "true" : undefined}>
      <img src={img.src} alt={img.alt} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} />
    </figure>
  );
}
