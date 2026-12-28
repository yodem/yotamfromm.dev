import type { ElementType, ReactNode } from "react";

/**
 * Reveal on scroll, as enhancement only: the content is fully visible at rest, with or without JS. Where the browser
 * supports scroll-driven animations and motion is allowed, it rises into place (`--rise`) as it enters the viewport.
 * Transform only, never opacity, so no text is ever caught faded (motion.css `.reveal`).
 */
export default function Reveal({ as: Tag = "div", className, children, ...rest }: { as?: ElementType; className?: string; children: ReactNode } & Record<string, unknown>) {
  return (
    <Tag className={className ? `reveal ${className}` : "reveal"} {...rest}>
      {children}
    </Tag>
  );
}
