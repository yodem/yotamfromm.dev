// Drafting provider switch for the /content pipeline. Claude drafts now (the Claude Code session running the
// command is the drafter; nothing is called from here). Gemini is built as an adapter that stays OFF until
// Yotam has a budget: it needs CONTENT_DRAFT_PROVIDER=gemini, CONTENT_GEMINI_ENABLED=1 and GEMINI_API_KEY.
// No real user data is ever part of a drafting prompt: only his own published writing, the run's files and
// public sources.

export const DRAFTING_PROVIDERS = ["claude", "gemini"] as const;
export type DraftingProvider = (typeof DRAFTING_PROVIDERS)[number];

type Env = Record<string, string | undefined>;

export function selectDraftingProvider(env: Env): DraftingProvider {
  const want = (env.CONTENT_DRAFT_PROVIDER ?? "claude").trim().toLowerCase();
  if (want === "claude") return "claude";
  if (want !== "gemini") throw new Error(`unknown drafting provider "${want}" (use claude or gemini)`);
  if (env.CONTENT_GEMINI_ENABLED !== "1") {
    throw new Error("the Gemini adapter is off: set CONTENT_GEMINI_ENABLED=1 once there is a Gemini budget");
  }
  if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set (Yotam types it; never put it in a file)");
  return "gemini";
}

export interface DraftRequest {
  prompt: string;
  model?: string;
}

/**
 * The Gemini adapter. Off by default: it refuses before any network call. Switching it on is a separate,
 * reviewed change (it needs the REST call and a cost cap), so the off state is the only one implemented.
 */
export const geminiAdapter = {
  async draft(_req: DraftRequest, env: Env): Promise<string> {
    selectDraftingProvider({ ...env, CONTENT_DRAFT_PROVIDER: "gemini" });
    throw new Error("the Gemini adapter is off in this build: drafting runs through Claude");
  },
};
