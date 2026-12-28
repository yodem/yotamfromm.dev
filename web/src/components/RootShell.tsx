import { getTranslations, setRequestLocale } from "next-intl/server";
import { dirOf, localeOfMode } from "@/i18n/routing";
import { themeScript } from "@/app/theme-script";
import { entryScript } from "@/app/entry-script";
import { SCENE_OF } from "@/lib/modes";
import { fontVariables } from "./fonts";
import Header, { type HeaderMode } from "./Header";
import Footer from "./Footer";
import Breadcrumbs from "./Breadcrumbs";
import JsonLd from "./seo/JsonLd";
import { siteGraph } from "@/lib/seo/jsonld";
import GuideAvatarServer from "./guide/GuideAvatarServer";
import Analytics from "./engagement/Analytics";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "../app/globals.css";

// The visible page: skip link, header, <main>, footer. Shared by the mode groups' <html> and by the 404 that the
// bare admin root renders inside its own <html>. `locale` and `scene` are the v1 call signature the admin 404 still
// uses and are ignored: the language is the mode's (localeOfMode: English for the developer, Hebrew for the rest) and
// the admin 404 renders the shared ("home") header in Hebrew.
export async function ShellBody({ mode = "home", children }: { mode?: HeaderMode; locale?: string; scene?: string; children: React.ReactNode }) {
  const locale = localeOfMode(mode);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "header" });
  return (
    <>
      <a className="skip" href="#main">
        {t("skip")}
      </a>
      <Header mode={mode} />
      {/* The trail sits between the header and <main> (its own nav landmark; the header keeps exactly one). */}
      <Breadcrumbs mode={mode} />
      <main id="main" tabIndex={-1} className="container">
        {/* Arriving from the Hebrew side: motion.css shows these bars for a moment (only when entry-script sets data-entry). */}
        {mode === "developer" ? (
          <div data-entry-skeleton="" aria-hidden="true">
            <span className="entry-bar entry-bar-title" />
            <span className="entry-bar" />
            <span className="entry-bar" />
            <span className="entry-bar entry-bar-short" />
            <span className="entry-bar entry-bar-block" />
          </div>
        ) : null}
        {children}
      </main>
      <Footer mode={mode} />
      {/* r8 G3/G6: the mode's character as the "for agents" menu (copy Markdown, .txt, llms.txt, Word where allowed). */}
      <GuideAvatarServer mode={mode} />
      {/* P7: renders nothing unless the build has NEXT_PUBLIC_GA_ID; with it, Google loads only after consent. */}
      <Analytics locale={locale} />
      {/* Vercel Web Analytics and Speed Insights: first-party and cookieless, only on Vercel (never in tests or the studio). */}
      {process.env.VERCEL ? (
        <>
          <VercelAnalytics />
          <SpeedInsights />
        </>
      ) : null}
    </>
  );
}

// One <html> per mode group (route groups are separate root layouts), so lang, dir, data-mode and data-scene are right in the
// static HTML (developer: lang="en" dir="ltr"; the other groups: lang="he" dir="rtl"). data-scene picks the colour set in tokens.css (together has its own scene).
export default async function RootShell({ mode, children }: { mode: HeaderMode; children: React.ReactNode }) {
  const locale = localeOfMode(mode);
  return (
    <html lang={locale} dir={dirOf(locale)} data-mode={mode} data-scene={SCENE_OF[mode]} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {mode === "developer" ? <script dangerouslySetInnerHTML={{ __html: entryScript }} /> : null}
      </head>
      <body>
        <JsonLd data={siteGraph({}, locale)} />
        <ShellBody mode={mode}>{children}</ShellBody>
      </body>
    </html>
  );
}
