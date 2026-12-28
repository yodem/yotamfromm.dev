// The site's side of the job webhook (POST /api/pipeline/webhook). The dev-server job signs every call with
// PIPELINE_WEBHOOK_SECRET (signature.ts); a call without a valid, fresh signature changes nothing.
//   state      → this week's count, the cap, the topic keys already used
//   claim      → a run id under the caps (or a refusal); stage 2 also gets his approved thesis and outline
//   heartbeat  → extends the lease between steps
//   finish     → records the stage result and mails Yotam (proposal, draft preview or failure)
//   alert      → a failure the job could not attach to a run (`weekly.mjs alert <text>`): mails Yotam
import { z } from "zod";
import type { Mailer } from "../email";
import { heT } from "../../i18n/he";
import { mailSubject, renderMail, type MailBlock, type MailLink } from "../mail/layout";
import { verifySignature } from "./signature";
import { LIMITS, MAX_RUNS_PER_WEEK, PIPELINE_MODES, RUN_STATUSES, SLUG_RE, type Stage } from "./stages";
import type { PipelineRun, RunStore } from "./store";

// The notification mails' copy lives in messages/he.json (pipeline.mail); mode names come from "modes".
const mail = (key: string, values: Record<string, string> = {}) => heT("pipeline.mail")(key, values);
const modeName = (m: string) => heT("modes")(m);

const week = z.string().regex(/^\d{4}-W\d{2}$/);
const mode = z.enum(PIPELINE_MODES);
const tokens = z.number().int().min(0).max(1e9);

const Event = z.discriminatedUnion("action", [
  z.object({ action: z.literal("state"), week }),
  z.object({
    action: z.literal("claim"),
    week,
    mode,
    stage: z.union([z.literal(1), z.literal(2)]),
    trigger: z.enum(["schedule", "manual", "dry-run"]),
    topic: z
      .object({ key: z.string().min(1).max(200), title: z.string().min(1).max(LIMITS.title), slug: z.string().regex(SLUG_RE).max(120) })
      .optional(),
  }),
  z.object({ action: z.literal("heartbeat"), runId: z.number().int().positive(), tokens }),
  z.object({
    action: z.literal("finish"),
    runId: z.number().int().positive(),
    status: z.enum(RUN_STATUSES),
    tokens,
    error: z.string().max(LIMITS.error).optional(),
    proposal: z.object({ thesis: z.string().max(LIMITS.thesis), outline: z.string().max(LIMITS.outline) }).optional(),
    draft: z
      .object({
        title: z.string().max(LIMITS.title),
        path: z.string().max(300).regex(/^web\/content\/items\/(developer|together|philosopher)\/[a-z0-9-]+\.md$/),
        markdown: z.string().max(LIMITS.draft),
        previewUrl: z.string().url().max(500).nullable(),
      })
      .optional(),
  }),
  z.object({ action: z.literal("alert"), detail: z.string().max(LIMITS.error) }),
]);

export interface WebhookDeps {
  store: RunStore;
  secret: string | undefined;
  mailer: Mailer | null;
  /** PIPELINE_NOTIFY_TO: where the notifications go. Unset → the admin "הרצות" screen is the only notice. */
  notifyTo: string | undefined;
  /** Absolute origin of the site, for links in the mails. */
  baseUrl: string;
  now: Date;
}

export type WebhookResult = { status: number; body: Record<string, unknown> };

const runsLink = (base: string, id?: number) => `${base}/admin/runs/${id ? `#run-${id}` : ""}`;

async function notify(deps: WebhookDeps, m: { event: string; title: string; heading: string; lead: string; blocks?: MailBlock[]; primary?: MailLink; links?: MailLink[] }, key: string): Promise<void> {
  if (!deps.mailer || !deps.notifyTo) return;
  const { html, text } = renderMail({ heading: m.heading, lead: m.lead, blocks: [...(m.blocks ?? []), ...(m.links ? [{ type: "links" as const, items: m.links }] : [])], primary: m.primary, footer: mail("footer") });
  await deps.mailer.send({ to: [deps.notifyTo], subject: mailSubject(m.event, m.title), text, html, idempotencyKey: `pipeline:${key}` });
}

async function notifyFinished(deps: WebhookDeps, run: PipelineRun): Promise<void> {
  const runs = runsLink(deps.baseUrl, run.id);
  const runsAll: MailLink = { label: mail("runs"), url: runs, allowHttp: true };
  if (run.status === "awaiting-approval") {
    await notify(
      deps,
      { event: mail("proposalEvent", { mode: modeName(run.mode) }), title: run.topicTitle, heading: mail("proposalHeading"), lead: mail("proposalLead", { topic: run.topicTitle }), primary: { label: mail("proposalCta"), url: runs, allowHttp: true } },
      `run-${run.id}`,
    );
  } else if (run.status === "draft-ready") {
    const title = run.draftTitle || run.topicTitle;
    const links: MailLink[] = [...(run.previewUrl ? [{ label: mail("draftPreview"), url: run.previewUrl, allowHttp: true }] : []), runsAll];
    await notify(deps, { event: mail("draftEvent", { mode: modeName(run.mode) }), title, heading: mail("draftHeading"), lead: mail("draftLead", { title }), links }, `run-${run.id}`);
  } else {
    await notify(
      deps,
      { event: mail("failedEvent"), title: run.topicTitle, heading: mail("failedHeading"), lead: mail("failedLead"), blocks: [{ type: "quote", text: `${run.status}: ${run.error ?? ""}` }], links: [runsAll] },
      `run-${run.id}`,
    );
  }
}

export async function handleJobWebhook(rawBody: string, signature: string | null, deps: WebhookDeps): Promise<WebhookResult> {
  if (!deps.secret) return { status: 503, body: { configured: false } };
  const check = verifySignature(deps.secret, rawBody, signature, deps.now.getTime());
  if (!check.ok) return { status: 401, body: { error: "signature", reason: check.reason } };
  let parsed;
  try {
    parsed = Event.safeParse(JSON.parse(rawBody));
  } catch {
    return { status: 400, body: { error: "invalid" } };
  }
  if (!parsed.success) return { status: 400, body: { error: "invalid" } };
  const e = parsed.data;
  const { store, now } = deps;

  switch (e.action) {
    case "state":
      return {
        status: 200,
        body: { week: e.week, count: await store.weekCount(e.week), cap: MAX_RUNS_PER_WEEK, usedTopics: await store.usedTopics() },
      };
    case "claim": {
      if (e.stage === 1 && !e.topic) return { status: 400, body: { error: "invalid" } };
      const r = await store.claim({ week: e.week, mode: e.mode, stage: e.stage as Stage, trigger: e.trigger, topic: e.topic }, now);
      if (!r.ok) return { status: 409, body: { ok: false, reason: r.reason } };
      const parent = r.run.parentId ? await store.get(r.run.parentId) : null;
      return {
        status: 200,
        body: {
          ok: true,
          run: { id: r.run.id, week: r.run.week, mode: r.run.mode, stage: r.run.stage, slug: r.run.slug, topicTitle: r.run.topicTitle },
          approved: parent ? { thesis: parent.approvedThesis, outline: parent.approvedOutline, approvedAt: parent.approvedAt } : null,
        },
      };
    }
    case "heartbeat":
      return (await store.heartbeat(e.runId, e.tokens, now))
        ? { status: 200, body: { ok: true } }
        : { status: 409, body: { ok: false, reason: "not-running" } };
    case "finish": {
      const run = await store.finish(e.runId, { status: e.status, tokens: e.tokens, error: e.error, proposal: e.proposal, draft: e.draft }, now);
      if (!run) return { status: 409, body: { ok: false, reason: "transition" } };
      await notifyFinished(deps, run).catch(() => {}); // a mail failure never undoes the recorded result
      return { status: 200, body: { ok: true, status: run.status } };
    }
    case "alert":
      await notify(
        deps,
        { event: mail("failedEvent"), title: "dev-server", heading: mail("failedHeading"), lead: mail("failedLead"), blocks: [{ type: "quote", text: e.detail }], links: [{ label: mail("runs"), url: runsLink(deps.baseUrl), allowHttp: true }] },
        `alert-${now.toISOString().slice(0, 13)}`,
      ).catch(() => {});
      return { status: 200, body: { ok: true } };
  }
}
