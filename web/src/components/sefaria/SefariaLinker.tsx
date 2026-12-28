"use client";

import { useEffect, useState } from "react";
import LinkerScript from "./LinkerScript";

// r8 G4: the layouts no longer read cookies() (that made every philosopher and together page dynamic). The B6 rule
// (the third-party script never runs next to an admin session) is kept: this asks the no-store /api/linker-gate
// route, which runs the same server check (gate.ts), and mounts the script only on {allowed: true}. Any failure
// (network, a bad answer) keeps the script out: the page reads the same without it.
export default function SefariaLinker() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/linker-gate", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { allowed?: boolean } | null) => {
        if (alive && j?.allowed === true) setAllowed(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return allowed ? <LinkerScript /> : null;
}
