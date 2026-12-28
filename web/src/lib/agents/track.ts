// Server-side counting of agent fetches and exports (r6 G28). Fire-and-forget: a failed count never fails the
// response, and nothing is counted (or even loaded) when view counting is off (no database or no secret).
import { after } from "next/server";
import { appSecret } from "../config";
import { clientIp } from "../http";
import { viewsEnabled } from "../views/config";
import { getExportStore, type ExportKind } from "../views/exports";
import { dayKey, ipKey, visitorKey } from "../views/visitor";
import { classifyUserAgent } from "./ua";

/** Counts one hit. Resolves either way; returns whether a row was written (tests). */
export async function recordHit(req: Request, kind: ExportKind, path: string): Promise<boolean> {
  try {
    if (!viewsEnabled()) return false;
    const secret = appSecret();
    if (!secret) return false;
    const store = await getExportStore();
    if (!store) return false;
    const ua = req.headers.get("user-agent") ?? "";
    const ip = clientIp(req);
    const day = dayKey();
    const { family, agent } = classifyUserAgent(ua);
    const r = await store.record({
      kind,
      path,
      family,
      agent,
      day,
      visitor: visitorKey(ip, ua, secret, day),
      ip: ipKey(ip, secret, day),
    });
    return r.counted;
  } catch (err) {
    console.error(`agents track: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return false;
  }
}

/**
 * Counts after the response is sent (Next's after()); outside a request scope (unit tests, scripts) it awaits the
 * count instead, so tests see the row.
 */
export async function trackAfter(req: Request, kind: ExportKind, path: string): Promise<void> {
  const task = async () => {
    await recordHit(req, kind, path);
  };
  try {
    after(task);
  } catch {
    await task();
  }
}
