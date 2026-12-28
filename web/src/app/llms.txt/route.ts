// GET /llms.txt (r6 G26, llmstxt.org): the site map for agents. Published content only; every fetch is counted (G28).
import { trackAfter } from "@/lib/agents/track";
import { llmsTxt } from "@/lib/agents/markdown";
import { contentDown, PLAIN_TYPE, textResponse } from "@/lib/agents/respond";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  let body: string;
  try {
    body = llmsTxt();
  } catch (err) {
    return contentDown("llms.txt", err);
  }
  await trackAfter(req, "llms", "/llms.txt");
  return textResponse(body, PLAIN_TYPE);
}
