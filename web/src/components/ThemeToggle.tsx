"use client";

import { useEffect, useState } from "react";
import { THEME_KEY } from "@/app/theme-script";
import { withTransition } from "./motion/view-transition";

// Constant name ("ערכת נושא כהה"), state in aria-pressed, and the pressed state also fills the button, so it is
// not shown by the glyph alone. The default follows the system (the head script); a click stores the choice in
// localStorage, which the head script reads before the next paint. The switch cross-fades through a View
// Transition where supported (opacity of the snapshots only), instantly with reduced motion.
// r2 S3: icon only, no visible words. The constant name is the aria-label; the state is aria-pressed.
export default function ThemeToggle({ label }: { label: string }) {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads DOM state after hydration
    setIsDark(document.documentElement.dataset.theme === "dark");
  }, []);
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      aria-pressed={isDark}
      onClick={() => {
        const next = isDark ? "light" : "dark";
        withTransition(() => {
          document.documentElement.dataset.theme = next;
        });
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {}
        setIsDark(!isDark);
      }}
    >
      <svg className="icon theme-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <svg className="icon theme-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
