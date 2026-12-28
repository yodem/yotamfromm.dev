"use client";

import ErrorView from "@/components/errors/ErrorView";
import { fontVariables } from "@/components/fonts";
import { themeScript } from "./theme-script";
import "./globals.css";

// The last resort: an error in a root layout itself (so no RootShell, header or footer can be trusted). Its own
// <html> and <body> with the token CSS, the home look, Hebrew. Nothing internal is shown.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="he" dir="rtl" data-mode="home" data-scene="home" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <main id="main" className="container">
          <ErrorView mode="home" code="500" onRetry={reset} digest={error.digest} />
        </main>
      </body>
    </html>
  );
}
