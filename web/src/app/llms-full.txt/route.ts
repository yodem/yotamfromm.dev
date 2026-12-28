// GET /llms-full.txt (r6 G26): every published item as Markdown, one file. Every fetch is counted (G28).
import { trackAfter } from "@/lib/agents/track";
import { llmsFullTxt } from "@/lib/agents/markdown";
import { contentDown, PLAIN_TYPE, textResponse } from "@/lib/agents/respond";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  let body: string;
  try {
    body = llmsFullTxt();
  } catch (err) {
    return contentDown("llms-full.txt", err);
  }
  await trackAfter(req, "llms-full", "/llms-full.txt");
  return textResponse(body, PLAIN_TYPE);
}
