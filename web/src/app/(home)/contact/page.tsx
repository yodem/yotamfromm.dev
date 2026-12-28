import { getTranslations } from "next-intl/server";
import ContactForm from "@/components/ContactForm";
import { GuideHint, ModeFigure } from "@/components/guide/Guide";
import { CONTACT_TOPICS } from "@/lib/contact";
import { MODES } from "@/lib/schema";
import "./contact.css";
import ReadHead from "@/components/philosopher/ReadHead";
import { LOCALE } from "@/i18n/routing";
import { emailParts } from "@/lib/email";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "contact" });
  return pageMetadata("/contact/", t("title"), t("intro"));
}

// The quiet way to get in touch (no services menu). The form posts to /api/contact (r8 A2: topic and side choices).
export default async function Contact() {
  const t = await getTranslations({ locale: LOCALE, namespace: "contact" });
  const f = await getTranslations({ locale: LOCALE, namespace: "contact.form" });
  const labels = {
    name: f("name"),
    email: f("email"),
    message: f("message"),
    organisation: f("organisation"),
    optional: f("optional"),
    submit: f("submit"),
    sending: f("sending"),
    sent: f("sent"),
    notOn: f("notOn"),
    emailPlaceholder: t("emailPlaceholder"),
    topicLegend: t("topicLegend"),
    modeLegend: t("modeLegend"),
    modeHint: t("modeHint"),
    errors: { invalid: f("errors.invalid"), rate_limited: f("errors.rate_limited"), generic: f("errors.generic") },
  };
  const m = await getTranslations({ locale: LOCALE, namespace: "modes" });
  // Both option lists are data: topics from api/contact/topics.json, sides from the modes (R-UX-31, R-TE-17).
  const modes = MODES.map((id) => ({ id, label: m(id) }));
  return (
    <div className="read-page">
      <div className="contact-head">
        <div>
          <ReadHead title={t("title")} lead={t("intro")} />
          <GuideHint id="contact" place="contact" text={t("greeting")} />
        </div>
        <ModeFigure mode="together" priority className="contact-guide" />
      </div>
      <div className="read-form">
        <ContactForm
          labels={labels}
          emailParts={emailParts()}
          locale={LOCALE}
          topics={[...CONTACT_TOPICS]}
          modes={modes}
          defaultMode="together"
        />
      </div>
    </div>
  );
}
