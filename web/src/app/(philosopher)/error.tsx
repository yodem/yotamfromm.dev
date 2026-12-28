"use client";

import ErrorView from "@/components/errors/ErrorView";

// An uncaught error in this group's pages (HTTP 500): the message and stack are never shown; "try again" calls reset().
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView mode="philosopher" code="500" onRetry={reset} digest={error.digest} />;
}
