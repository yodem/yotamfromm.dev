import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createStubMailer, type SentMail } from "../../src/lib/email";
import { signBody, verifySignature, SIGNATURE_TOLERANCE_S } from "../../src/lib/pipeline-runs/signature";
import { createRunStore, type RunStore } from "../../src/lib/pipeline-runs/store";
import { handleJobWebhook, type WebhookDeps } from "../../src/lib/pipeline-runs/webhook";
import { httpApi } from "../../scripts/content/weekly/api";
// Each handler test boots a PGlite database: seconds on the shared dev server, so the 5 s default is too tight.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// The signed webhook between the dev-server job and the site (E7), both the signature and the handler behind it.
const SECRET = "test-secret-not-a-real-one";
const NOW = new Date("2026-10-26T05:00:00Z");

describe("signature", () => {
  const body = JSON.stringify({ action: "state", week: "2026-W44" });

  it("accepts a fresh, matching signature", () => {
    expect(verifySignature(SECRET, body, signBody(SECRET, body, NOW.getTime()), NOW.getTime())).toEqual({ ok: true });
  });
  it("rejects a tampered body", () => {
    const sig = signBody(SECRET, body, NOW.getTime());
    expect(verifySignature(SECRET, body.replace("W44", "W45"), sig, NOW.getTime())).toEqual({ ok: false, reason: "mismatch" });
  });
  it("rejects the wrong secret", () => {
    expect(verifySignature(SECRET, body, signBody("other", body, NOW.getTime()), NOW.getTime())).toEqual({ ok: false, reason: "mismatch" });
  });
  it("rejects a stale or future timestamp (replay)", () => {
    const old = signBody(SECRET, body, NOW.getTime() - (SIGNATURE_TOLERANCE_S + 1) * 1000);
    expect(verifySignature(SECRET, body, old, NOW.getTime())).toEqual({ ok: false, reason: "stale" });
    const future = signBody(SECRET, body, NOW.getTime() + (SIGNATURE_TOLERANCE_S + 1) * 1000);
    expect(verifySignature(SECRET, body, future, NOW.getTime())).toEqual({ ok: false, reason: "stale" });
  });
  it("rejects a missing or malformed header, and anything without a secret", () => {
    expect(verifySignature(SECRET, body, null, NOW.getTime())).toEqual({ ok: false, reason: "missing" });
    expect(verifySignature(SECRET, body, "t=1,v1=abc", NOW.getTime())).toEqual({ ok: false, reason: "malformed" });
    expect(verifySignature("", body, signBody(SECRET, body), NOW.getTime())).toEqual({ ok: false, reason: "no-secret" });
    expect(() => signBody("", body)).toThrow();
  });
});

describe("job webhook handler", () => {
  let store: RunStore;
  let outbox: SentMail[];
  let deps: WebhookDeps;
  const call = (payload: unknown, opts: { secret?: string; at?: Date } = {}) => {
    const raw = JSON.stringify(payload);
    return handleJobWebhook(raw, signBody(opts.secret ?? SECRET, raw, (opts.at ?? NOW).getTime()), deps);
  };

  beforeEach(async () => {
    store = createRunStore(await createPgliteClient());
    outbox = [];
    deps = { store, secret: SECRET, mailer: createStubMailer(outbox), notifyTo: "owner@example.test", baseUrl: "https://site.test", now: NOW };
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  it("503 without a secret, 401 on a bad signature; nothing is recorded", async () => {
    expect((await handleJobWebhook("{}", null, { ...deps, secret: undefined })).status).toBe(503);
    const claim = { action: "claim", week: "2026-W44", mode: "developer", stage: 1, trigger: "schedule", topic: { key: "t1", title: "נושא", slug: "t-1" } };
    expect((await call(claim, { secret: "wrong" })).status).toBe(401);
    expect((await call(claim, { at: new Date(NOW.getTime() - 3_600_000) })).status).toBe(401);
    expect(await store.weekCount("2026-W44")).toBe(0);
  });

  it("400 on an invalid event (bad mode, a draft path outside web/content/items, stage 1 without topic)", async () => {
    expect((await call({ action: "claim", week: "2026-W44", mode: "admin", stage: 1, trigger: "schedule" })).status).toBe(400);
    expect((await call({ action: "claim", week: "2026-W44", mode: "developer", stage: 1, trigger: "schedule" })).status).toBe(400);
    const bad = { action: "finish", runId: 1, status: "draft-ready", tokens: 1, draft: { title: "x", path: "../../etc/passwd", markdown: "", previewUrl: null } };
    expect((await call(bad)).status).toBe(400);
  });

  it("claim → finish (proposal) mails a link to the approval screen; stage 2 gets his approved text", async () => {
    const c = await call({ action: "claim", week: "2026-W44", mode: "philosopher", stage: 1, trigger: "schedule", topic: { key: "t1", title: "נושא", slug: "t-1" } });
    expect(c).toMatchObject({ status: 200, body: { ok: true, approved: null } });
    const id = (c.body.run as { id: number }).id;
    expect((await call({ action: "heartbeat", runId: id, tokens: 10 })).status).toBe(200);
    const f = await call({ action: "finish", runId: id, status: "awaiting-approval", tokens: 20, proposal: { thesis: "הצעה", outline: "- [ ] א" } });
    expect(f).toMatchObject({ status: 200, body: { status: "awaiting-approval" } });
    expect(outbox).toHaveLength(1);
    expect(outbox[0].text).toContain(`https://site.test/admin/runs/#run-${id}`);

    expect((await call({ action: "claim", week: "2026-W44", mode: "philosopher", stage: 2, trigger: "schedule" })).body).toEqual({ ok: false, reason: "no-approved-outline" });
    await store.approve(id, "התזה שלו", "- [x] א\n", NOW);
    const two = await call({ action: "claim", week: "2026-W44", mode: "philosopher", stage: 2, trigger: "schedule" });
    expect(two.body).toMatchObject({ ok: true, approved: { thesis: "התזה שלו", outline: "- [x] א\n" } });
  });

  it("a finish the run's state does not allow is a 409 and sends no mail", async () => {
    const c = await call({ action: "claim", week: "2026-W44", mode: "developer", stage: 1, trigger: "manual", topic: { key: "t1", title: "נ", slug: "t-1" } });
    const id = (c.body.run as { id: number }).id;
    const draft = { title: "x", path: "web/content/items/developer/t-1.md", markdown: "status: draft", previewUrl: null };
    expect((await call({ action: "finish", runId: id, status: "draft-ready", tokens: 1, draft })).status).toBe(409);
    expect(outbox).toHaveLength(0);
  });

  it("a failure and an alert both mail Yotam; no recipient → no mail, still recorded", async () => {
    const c = await call({ action: "claim", week: "2026-W44", mode: "developer", stage: 1, trigger: "manual", topic: { key: "t1", title: "נ", slug: "t-1" } });
    const id = (c.body.run as { id: number }).id;
    await call({ action: "finish", runId: id, status: "failed", tokens: 1, error: "step timeout" });
    await call({ action: "alert", detail: "service failed" });
    expect(outbox.map((m) => m.subject)).toEqual([expect.stringContaining("נכשלה"), expect.stringContaining("נכשלה")]);
    deps.notifyTo = undefined;
    await call({ action: "alert", detail: "again" });
    expect(outbox).toHaveLength(2);
    expect((await store.get(id))?.status).toBe("failed");
  });

  it("the job's http client signs what the handler verifies", async () => {
    const fetchFn = (async (_url: string, init: RequestInit) => {
      const headers = init.headers as Record<string, string>;
      const r = await handleJobWebhook(String(init.body), headers["x-pipeline-signature"], { ...deps, now: new Date() });
      return new Response(JSON.stringify(r.body), { status: r.status });
    }) as unknown as typeof fetch;
    const api = httpApi({ url: "https://site.test/api/pipeline/webhook/", header: "x-pipeline-signature", sign: (b) => signBody(SECRET, b), fetch: fetchFn });
    expect(await api.state("2026-W44")).toEqual({ count: 0, cap: 8, usedTopics: [] });
    const c = await api.claim({ week: "2026-W44", mode: "together", stage: 1, trigger: "manual", topic: { key: "k", title: "t", slug: "s" } });
    expect(c.ok).toBe(true);
    const bad = httpApi({ url: "x", header: "x-pipeline-signature", sign: (b) => signBody("wrong", b), fetch: fetchFn });
    await expect(bad.state("2026-W44")).rejects.toThrow(/401/);
  });
});
