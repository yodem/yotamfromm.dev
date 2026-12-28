"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { settleTransition } from "./view-transition";

/** Ends a pending in-app View Transition once the new path has rendered. Rendered once, in the header. */
export default function RouteSettled() {
  const pathname = usePathname();
  useEffect(() => {
    settleTransition();
  }, [pathname]);
  return null;
}
