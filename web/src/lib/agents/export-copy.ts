// The export panel's labels (r6 G27): the shape of messages/he.json "export". Type only, safe for the client.
import type { HeMessages } from "@/i18n/he";

/** agentLine is the raw template "Read {mdUrl} (Yotam Fromm, {title})"; the panel fills it in the browser. */
export type ExportCopy = HeMessages["export"];

/** The labels of the "לסוכנים" menu (messages/he.json "export.actions"). */
export type AgentActionsLabels = HeMessages["export"]["actions"];
