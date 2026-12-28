// "Run now" (admin): a request to PIPELINE_TRIGGER_URL, signed with PIPELINE_WEBHOOK_SECRET. The listener that
// answered it was removed (docs/adr/0006): leave the variable unset and the button stays off.
import { SIGNATURE_HEADER, signBody } from "./signature";
import type { PipelineMode, Stage } from "./stages";

export const TRIGGER_TIMEOUT_MS = 5_000;

export function triggerConfig(env: Record<string, string | undefined> = process.env): { url: string; secret: string } | null {
  const url = env.PIPELINE_TRIGGER_URL;
  const secret = env.PIPELINE_WEBHOOK_SECRET;
  if (!url || !secret || !/^https?:\/\//.test(url)) return null;
  return { url, secret };
}

export type TriggerOutcome = "started" | "busy" | "refused" | "unreachable";

export async function sendRunNow(
  cfg: { url: string; secret: string },
  req: { stage: Stage; mode: PipelineMode | "all" },
  now: Date = new Date(),
): Promise<TriggerOutcome> {
  const body = JSON.stringify({ action: "run", stage: req.stage, mode: req.mode, at: now.toISOString() });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TRIGGER_TIMEOUT_MS);
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: { "content-type": "application/json", [SIGNATURE_HEADER]: signBody(cfg.secret, body, now.getTime()) },
      body,
      signal: ctrl.signal,
    });
    if (res.status === 202) return "started";
    if (res.status === 409) return "busy";
    return "refused";
  } catch {
    return "unreachable";
  } finally {
    clearTimeout(timer);
  }
}
