import type { ElementType, ReactNode } from "react";

/**
 * A list whose items rise in one after another on first paint: `--stagger` apart, the whole run capped at
 * `--stagger-max` (400ms). Transform only; every item is visible from the first frame (motion.css `.stagger`).
 * Use `as="ul"`/`"ol"` with <li> children, or any element whose direct children are the items.
 */
export default function Stagger({ as: Tag = "ul", className, children, ...rest }: { as?: ElementType; className?: string; children: ReactNode } & Record<string, unknown>) {
  return (
    <Tag className={className ? `stagger ${className}` : "stagger"} {...rest}>
      {children}
    </Tag>
  );
}
