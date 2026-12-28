// The export panel (r6 G27), server half: reads its labels from the page's catalogue ("export") and renders the client
// panel (ExportPanelClient.tsx) with them, so the catalogues are never bundled for the browser. Shared signature:
// <ExportPanel url mdUrl title/>.
import type { Locale } from "@/i18n/routing";
import { exportCopy } from "@/lib/agents/copy";
import { siteUrl } from "@/lib/site";
import ExportPanelClient, { type ExportPanelProps } from "./ExportPanelClient";

export type { ExportPanelProps };

/** `locale` is the page's (the item's mode: English for the developer section); the default is Hebrew. */
export default function ExportPanel({ locale = "he", ...props }: ExportPanelProps & { locale?: Locale }) {
  return <ExportPanelClient {...props} copy={exportCopy(locale)} siteUrl={siteUrl()} />;
}

export { ExportPanel };
