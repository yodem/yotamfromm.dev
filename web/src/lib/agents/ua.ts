// Who fetched an agent endpoint (r6 G28): the user-agent family (agent / bot / browser) and, for known agents, a
// fixed name from the list below. The raw user-agent string is never stored: only the family and one of these names.
import { isBotUserAgent } from "../views/visitor";

export type UaFamily = "agent" | "bot" | "browser";

/**
 * AI assistants, AI crawlers and the HTTP libraries agents fetch with. Checked BEFORE the generic bot test
 * (views/visitor.ts already counts gptbot and claudebot as bots, so the order decides). First match wins.
 */
const AGENTS: [name: string, re: RegExp][] = [
  ["Claude-User", /claude-user/i],
  ["Claude-SearchBot", /claude-searchbot/i],
  ["ClaudeBot", /claudebot|claude-web|anthropic-ai/i],
  ["ChatGPT-User", /chatgpt-user/i],
  ["OAI-SearchBot", /oai-searchbot/i],
  ["GPTBot", /gptbot/i],
  ["Perplexity-User", /perplexity-user/i],
  ["PerplexityBot", /perplexitybot/i],
  ["Google-Extended", /google-extended|google-cloudvertexbot|googleother/i],
  ["Gemini", /gemini/i],
  ["MistralAI-User", /mistralai-user/i],
  ["Meta-AI", /meta-externalagent|meta-externalfetcher|facebookbot/i],
  ["Applebot-Extended", /applebot-extended/i],
  ["Amazonbot", /amazonbot/i],
  ["CCBot", /ccbot/i],
  ["Bytespider", /bytespider/i],
  ["cohere-ai", /cohere-ai|cohere-training/i],
  ["DuckAssistBot", /duckassistbot/i],
  ["YouBot", /youbot/i],
  ["Diffbot", /diffbot/i],
  ["Codex", /\bcodex\b/i],
  ["Cursor", /\bcursor\b/i],
  ["curl", /^curl\//i],
  ["wget", /^wget\//i],
  ["python", /python-requests|python-urllib|python-httpx|aiohttp/i],
  ["node", /node-fetch|undici|axios|^node\b/i],
  ["go-http", /go-http-client/i],
];

export interface UaClass {
  family: UaFamily;
  /** A fixed name from the list (agents), "bot" or "browser". Never the raw string. */
  agent: string;
}

export function classifyUserAgent(ua: string | null | undefined): UaClass {
  const s = (ua ?? "").trim();
  for (const [name, re] of AGENTS) if (re.test(s)) return { family: "agent", agent: name };
  if (isBotUserAgent(s)) return { family: "bot", agent: "bot" };
  return { family: "browser", agent: "browser" };
}
