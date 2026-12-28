// The guide avatar's server half (r8 B10): reads the "for agents" labels from the mode's catalogue (export.actions) so
// the catalogues are never bundled for the browser. Mount once per layout: <GuideAvatarServer mode={mode} />.
import { localeOfMode } from "@/i18n/routing";
import { agentActionsLabels } from "@/lib/agents/copy";
import type { Mode } from "@/lib/schema";
import { siteUrl } from "@/lib/site";
import GuideAvatar from "./GuideAvatar";

export default function GuideAvatarServer({ mode = "home" }: { mode?: Mode | "home" }) {
  return <GuideAvatar labels={agentActionsLabels(localeOfMode(mode))} siteUrl={siteUrl()} />;
}
