import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import type { Mode } from "@/lib/schema";
import { EMPLOYER_URL } from "@/lib/site";

// The employer line is the current role (r8 C1), identical to cv.currentRole and the JSON-LD jobTitle: in Hebrew, or in
// English on the developer section (pass its mode).
export default async function Employer({ mode }: { mode?: Mode }) {
  const t = await getTranslations({ locale: localeOfMode(mode), namespace: "employer" });
  return (
    <p className="employer">
      <a href={EMPLOYER_URL} rel="noopener noreferrer">
        {t("line")}
      </a>
    </p>
  );
}
