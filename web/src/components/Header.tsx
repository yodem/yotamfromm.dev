import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import { MODE_HOME, MODES, type Mode } from "@/lib/modes";
import AppLink from "./AppLink";
import MenuPanel from "./MenuPanel";
import ModeToggle from "./ModeToggle";
import SearchEntry, { DrawerSearch } from "./search/SearchEntry";
import SearchShortcut from "./search/SearchShortcut";
import SectionNav, { type NavItem } from "./SectionNav";
import ThemeToggle from "./ThemeToggle";
import SiteMark from "./SiteMark";
import RouteSettled from "./motion/RouteSettled";
import { NAV_DATA, type NavData } from "@/lib/nav-data";
import { searchHref } from "@/lib/search/paths";

export type HeaderMode = Mode | "home";

/** 5-7 section links per mode: its overview and section indexes, then the shared links (at most 7 in all). */
export async function navItems(mode: HeaderMode, navData: NavData = NAV_DATA): Promise<NavItem[]> {
  const locale = localeOfMode(mode);
  const n = await getTranslations({ locale, namespace: "nav" });
  const m = await getTranslations({ locale, namespace: "modes" });
  const own = navData.menus[mode].map((item) => {
    if ("label" in item) return { href: item.href, label: item.label };
    const modeLabel = mode === "home" ? MODES.includes(item.labelKey as Mode) : false;
    const href = mode !== "home" && item.labelKey === "overview" ? MODE_HOME[mode] : item.href;
    return { href, label: modeLabel ? m(item.labelKey) : n(item.labelKey) };
  });
  const shared = navData.menus.shared.map((item) => ({
    href: item.labelKey === "contact" && mode !== "home" ? `${item.href}?mode=${mode}` : item.href,
    label: n(item.labelKey),
  }));
  return [...own, ...shared].slice(0, 7);
}

// The one persistent header, on every public page (DESIGN.md, r8 G1): one row across the whole viewport. In reading
// order: the name (links home), the mode's 5-7 sections (two-cue you-are-here), the mode switch, the search link, the
// icon-only theme toggle. The header exposes its height as --header-h (shell.css). Below 64rem the sections and the mode switch
// fold into a drawer behind a "תפריט" button. The header keeps its place through View Transitions (view-transition-name
// in motion.css).
export default async function Header({ mode }: { mode: HeaderMode }) {
  const locale = localeOfMode(mode);
  const t = await getTranslations({ locale, namespace: "header" });
  const m = await getTranslations({ locale, namespace: "modes" });
  const items = await navItems(mode);
  const s = await getTranslations({ locale, namespace: "search" });
  const search = searchHref(mode);
  // r14 (reader): "יחד" and "פילוסוף" are Hebrew names, kept Hebrew in the English menu (lang="he" on them); "Developer" is English.
  const he = await getTranslations({ locale: "he", namespace: "modes" });
  const hebrew: Mode[] = locale === "he" ? [] : ["together", "philosopher"];
  return (
    <header className="site-header" data-mode={mode}>
      <div className="header-inner">
        <AppLink className="brand" href="/">
          <SiteMark className="brand-mark" size={28} />
          {t("name")}
        </AppLink>
        <SearchEntry href={search} label={s("entry")} />
        <ThemeToggle label={t("theme")} />
        <MenuPanel label={t("menu")} close={t("closeMenu")} search={<DrawerSearch href={search} label={s("field")} hint={s("entry")} />}>
          <SectionNav items={items} label={t("sections")} />
          <ModeToggle group={t("modeGroup")} labels={{ developer: m("developer"), together: he("together"), philosopher: he("philosopher") }} hebrew={hebrew} />
        </MenuPanel>
      </div>
      <SearchShortcut href={search} />
      <RouteSettled />
    </header>
  );
}
