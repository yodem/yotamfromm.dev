import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import { MODE_HOME, MODES, type Mode } from "@/lib/modes";
import AppLink from "./AppLink";
import PageHead from "./PageHead";

// The 404 (status from notFound()): in the mode's language (English on the developer section, Hebrew elsewhere), with
// a way into each mode and home.
export default async function NotFoundView({ mode }: { mode?: Mode } = {}) {
  const locale = localeOfMode(mode);
  const t = await getTranslations({ locale, namespace: "notFound" });
  const m = await getTranslations({ locale, namespace: "modes" });
  return (
    <PageHead title={t("title")} lead={t("body")}>
      <ul className="link-list">
        {MODES.map((x) => (
          <li key={x}>
            <AppLink href={MODE_HOME[x]}>{m(x)}</AppLink>
          </li>
        ))}
        <li>
          <AppLink href="/">{t("home")}</AppLink>
        </li>
      </ul>
    </PageHead>
  );
}
