"use client";

import { useEffect, useState } from "react";
import { joinEmail, noscriptEmail } from "@/lib/email";

// The server sends only the parts and a placeholder. The address is assembled after mount, so the
// prerendered HTML never contains it in one piece.
export default function EmailLink({ parts, placeholder }: { parts: string[]; placeholder: string }) {
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- assembled on the client on purpose
    setAddress(joinEmail(parts));
  }, [parts]);
  return (
    <span className="email-link">
      {address ? <a href={`mailto:${address}`}>{address}</a> : <span>{placeholder}</span>}
      <noscript> {noscriptEmail(parts)}</noscript>
    </span>
  );
}
