// Hebrew copy of the agents export (r6 G26-G28), from messages/he.json ("agents", "export", "admin.agents").
// Server code only. G31: never "רשומה"/"רשומות" here: the section is "בלוג" and one item is a "פוסט".
import { copyOf, HE, tFor } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";
import type { AgentActionsLabels, ExportCopy } from "./export-copy";

/** The agents export's copy in one locale (English for the developer section's twins, llms.txt entries and exports). */
export const agentsCopy = (locale: Locale = "he") => ({
  ...copyOf(locale).agents,
  types: copyOf(locale).agents.types as Record<string, string>,
});

export const AGENTS_COPY = agentsCopy("he");

export const EXPORT_COPY = {
  ...HE.export,
  /** The ready line an agent gets: "Read <url>.md (Yotam Fromm, <title>)", G27. Kept in English for the agent. */
  agentLine: (mdUrl: string, title: string) => tFor("he", "export")("agentLine", { mdUrl, title }),
};

/** The plain labels for the client panel (agentLine stays a raw template), in the locale of the page. */
export const exportCopy = (locale: Locale = "he"): ExportCopy => copyOf(locale).export;

/** The labels of the "for agents" menu (AgentActions), in the locale of the page. */
export const agentActionsLabels = (locale: Locale = "he"): AgentActionsLabels => copyOf(locale).export.actions;

export const ADMIN_AGENTS_COPY = {
  ...HE.admin.agents,
  kinds: HE.admin.agents.kinds as Record<string, string>,
  families: HE.admin.agents.families as Record<string, string>,
};
