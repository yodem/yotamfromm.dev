import type { ElementType, ReactNode } from "react";
import "@/styles/philosopher.css";

// The Committed rose field: book cloth (--band) with a binding strip (--band-deep) along the inline-start edge and a
// gold stitch (--thread) sewn through it. Inside, every ink role is remapped to --on-band (philosopher.css), so
// links, the focus fill, buttons and the sample tag stay legible on the rose in both themes.
export default function Band({ as: Tag = "div", className, children, ...rest }: { as?: ElementType; className?: string; children: ReactNode } & Record<string, unknown>) {
  return (
    <Tag className={className ? `ph-band ${className}` : "ph-band"} {...rest}>
      <span className="ph-band-binding" aria-hidden="true" />
      <div className="ph-band-inner">{children}</div>
    </Tag>
  );
}
