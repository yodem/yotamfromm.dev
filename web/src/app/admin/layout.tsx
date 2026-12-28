import "../globals.css";
import { themeScript } from "../theme-script";
import { fontVariables } from "@/components/fonts";

// The admin's own root layout: bare on purpose (no public chrome). Hebrew, right to left, like the rest of v3.
// Every page re-checks the allowlist itself (adminPage) before it renders anything; the X-Robots-Tag and
// Cache-Control headers in next.config.ts cover everything under /admin.
// Design (v3 T4): the same fonts and theme script as the public site. The html stays data-scene="home" so the 404
// looks like any missing page; the admin scene (Restrained) switches on only where an admin page renders its
// .admin-bar (tokens.css: :root:has(.admin-bar)).
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" data-scene="home" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
