import { getTranslations } from "next-intl/server";
import NotFoundView from "@/components/NotFoundView";
import { ShellBody } from "@/components/RootShell";

// What notFound() shows under /admin: the site's own 404 (Hebrew, like the admin), with the same text,
// title and status as any missing address, so a non-admin learns nothing from it. Rendered inside the bare
// admin <html>, with no admin chrome. (<title> here is hoisted into <head> by React; not-found files take no
// generateMetadata.)
export default async function AdminNotFound() {
  const t = await getTranslations({ locale: "he", namespace: "notFound" });
  return (
    <>
      <title>{t("title")}</title>
      <ShellBody locale="he" scene="home">
        <NotFoundView />
      </ShellBody>
    </>
  );
}
