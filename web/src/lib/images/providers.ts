// Image provider switch: one config value, IMAGE_PROVIDER = codex | gemini | placeholder (default codex).
// Gemini is built but OFF until Yotam has a budget: it needs IMAGE_GEMINI_ENABLED=1 and GEMINI_API_KEY (he types the
// key; it never goes in a file). "manual" exists in the schema for images Yotam uploads; the switch never picks it.
export const IMAGE_GENERATORS = ["codex", "gemini", "placeholder"] as const;
export type ImageGenerator = (typeof IMAGE_GENERATORS)[number];

type Env = Record<string, string | undefined>;

export function selectImageProvider(env: Env): ImageGenerator {
  const want = (env.IMAGE_PROVIDER ?? "codex").trim().toLowerCase();
  if (want === "codex" || want === "placeholder") return want;
  if (want !== "gemini") throw new Error(`unknown image provider "${want}" (use codex, gemini or placeholder)`);
  if (env.IMAGE_GEMINI_ENABLED !== "1") {
    throw new Error("the Gemini image adapter is off: set IMAGE_GEMINI_ENABLED=1 once there is a Gemini budget");
  }
  if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set (Yotam types it; never put it in a file)");
  return "gemini";
}

export interface ResolvedProvider {
  provider: ImageGenerator;
  fallbackReason?: string;
}

/** The selected provider, or the placeholder with a reason when Codex was selected but is not usable here. */
export function resolveImageProvider(env: Env, ctx: { codexAvailable: boolean; codexReason?: string }): ResolvedProvider {
  const provider = selectImageProvider(env);
  if (provider === "codex" && !ctx.codexAvailable) {
    return { provider: "placeholder", fallbackReason: `codex unavailable${ctx.codexReason ? `: ${ctx.codexReason}` : ""}` };
  }
  return { provider };
}
