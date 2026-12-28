import { otherMethod } from "@/lib/admin-guard";
import { getMailer } from "@/lib/email";
import { json, notConfigured, unavailable } from "@/lib/http";
import { MAX_BODY_BYTES, SIGNATURE_HEADER } from "@/lib/pipeline-runs/signature";
import { getRunStore } from "@/lib/pipeline-runs/store";
import { handleJobWebhook } from "@/lib/pipeline-runs/webhook";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The dev-server job's signed calls (claim, heartbeat, finish, alert). See lib/pipeline-runs/webhook.ts. */
export async function POST(req: Request) {
  const secret = process.env.PIPELINE_WEBHOOK_SECRET;
  if (!secret) return notConfigured();
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);
  const raw = await req.text().catch(() => null);
  if (raw == null || Buffer.byteLength(raw) > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);
  let store;
  try {
    store = await getRunStore();
  } catch {
    return unavailable();
  }
  if (!store) return notConfigured();
  try {
    const r = await handleJobWebhook(raw, req.headers.get(SIGNATURE_HEADER), {
      store,
      secret,
      mailer: getMailer(),
      notifyTo: process.env.PIPELINE_NOTIFY_TO,
      baseUrl: siteUrl(),
      now: new Date(),
    });
    return json(r.body, r.status);
  } catch {
    return unavailable();
  }
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
