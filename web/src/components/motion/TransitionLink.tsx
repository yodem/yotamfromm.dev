"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { navigateWithTransition } from "./view-transition";

type Props = ComponentProps<typeof Link> & { href: string };

/**
 * A link inside the same mode that animates the route change with a View Transition (progressive: a plain
 * navigation where unsupported or with reduced motion). For links to another mode use a plain <a> or AppLink:
 * that is a document navigation, and CSS @view-transition already animates it.
 */
export default function TransitionLink({ href, onClick, ...rest }: Props) {
  const router = useRouter();
  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target && rest.target !== "_self") return;
    if (!href.startsWith("/") || href.startsWith("//")) return;
    e.preventDefault();
    navigateWithTransition(() => router.push(href));
  }
  return <Link prefetch={false} href={href} onClick={handle} {...rest} />;
}
