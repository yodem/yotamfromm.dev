import Link from "next/link";
import type { ComponentProps } from "react";

// One place for link behaviour. Prefetch is off so a statically exported copy of the site never
// requests `?_rsc=` payloads it cannot serve. Task 4 may change this in one spot.
export default function AppLink(props: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props} />;
}
