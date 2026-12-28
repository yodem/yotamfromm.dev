// "לסוכנים", server half (r8 G3): reads the labels from messages/he.json ("export.actions") so he.json is never bundled
// for the browser, and renders the client menu. Mount this one: <AgentActionsServer pathname="/about/" />.
import type { Locale } from "@/i18n/routing";
import { agentActionsLabels } from "@/lib/agents/copy";
import { siteUrl } from "@/lib/site";
import AgentActions from "./AgentActions";

export default function AgentActionsServer({ pathname, locale = "he" }: { pathname: string; locale?: Locale }) {
  return <AgentActions pathname={pathname} labels={agentActionsLabels(locale)} siteUrl={siteUrl()} />;
}
