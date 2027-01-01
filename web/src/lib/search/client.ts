// What a page uses: load the facts, load the text, search. The work happens in worker.ts; without workers the same
// session runs here. Every failure is said as a failure, never as an empty result.
import type { Found } from "./engine";
import {
  createSession,
  TIMEOUT_MS,
  type FailReason,
  type MetaResult,
  type QueryResult,
  type Request,
  type Response,
  type SessionOptions,
  type TextResult,
} from "./worker";

export type { FailReason, MetaResult, TextResult };
export type Answer =
  | { state: "found"; query: string; found: Found; titlesOnly: boolean }
  | { state: "failed"; reason: FailReason }
  /** A newer query was asked meanwhile: ignore this one. */
  | { state: "stale" };

export interface SearchClient {
  /** Memoised while it works; after a failure, calling again is the retry. */
  loadMeta(): Promise<MetaResult>;
  /** Loads the facts first if needed. Same retry rule. */
  loadText(): Promise<TextResult>;
  /** Titles, tags and summaries only until loadText has succeeded (titlesOnly). */
  search(query: string): Promise<Answer>;
  close(): void;
}

export interface ClientOptions extends SessionOptions {
  /** null: run on the page. */
  createWorker?: (() => Worker) | null;
}

const defaultWorker = () =>
  typeof Worker === "undefined" ? null : () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

type Wire<T = Request> = T extends Request ? Omit<T, "id"> : never;

export function createSearchClient(options: ClientOptions = {}): SearchClient {
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const address = (path: string) => (typeof location === "undefined" ? path : new URL(path, location.href).href);
  const waiting = new Map<number, { req: Request; done: (r: Response["result"]) => void }>();
  let ids = 0;
  let latest = 0;
  let worker: Worker | undefined;
  let local: ReturnType<typeof createSession> | undefined;
  let meta: Promise<MetaResult> | undefined;
  let text: Promise<TextResult> | undefined;
  let closed = false;

  /** The loads that succeeded, in order. */
  const had: Request[] = [];
  const settle = ({ id, result }: Response) => {
    const asked = waiting.get(id);
    if (asked && asked.req.type !== "search" && result.ok) had.push(asked.req);
    asked?.done(result);
    waiting.delete(id);
  };
  /** On the page only: settled once the files the worker had are read again. */
  let ready: Promise<unknown> = Promise.resolve();
  const run = (req: Request) => void ready.then(() => local!(req)).then(settle);

  /** The worker did not start or broke: go on here, with the files it had already read. */
  function fallBack() {
    if (local || closed) return;
    worker?.terminate();
    worker = undefined;
    local = createSession(options);
    for (const req of had) {
      ready = ready.then(async () => {
        const { result } = await local!(req);
        if (result.ok) return;
        // so that a retry reads again: without the facts the session starts over, without the text only that
        if (req.type === "meta") meta = undefined;
        text = undefined;
      });
    }
    for (const { req } of waiting.values()) run(req);
  }

  const make = options.createWorker === undefined ? defaultWorker() : options.createWorker;
  try {
    worker = make?.();
  } catch {
    worker = undefined;
  }
  if (worker) {
    worker.addEventListener("message", (e: MessageEvent<Response>) => settle(e.data));
    worker.addEventListener("error", fallBack);
  } else local = createSession(options);

  function ask<T>(wire: Wire): Promise<T> {
    const req = { ...wire, id: ++ids } as Request;
    if (closed) return Promise.resolve({ ok: false, reason: "network" } as T);
    return new Promise<T>((done) => {
      // The session aborts a slow file itself; this also covers a worker that never answers.
      const timer = setTimeout(() => {
        waiting.delete(req.id);
        done({ ok: false, reason: "timeout" } as T);
        if (worker) fallBack(); // it stopped answering: end it, so that a retry is answered
      }, timeoutMs + 10_000); // room for indexing after a slow download
      waiting.set(req.id, {
        req,
        done: (r) => {
          clearTimeout(timer);
          done(r as T);
        },
      });
      if (worker) worker.postMessage(req);
      else run(req);
    });
  }

  function loadMeta(): Promise<MetaResult> {
    meta ??= ask<MetaResult>({ type: "meta", url: address("/search-index/meta.json") }).then((r) => {
      if (!r.ok) meta = undefined;
      return r;
    });
    return meta;
  }

  return {
    loadMeta,
    loadText() {
      text ??= loadMeta()
        .then((m) => (m.ok ? ask<TextResult>({ type: "text", url: address("/search-index/text.json") }) : m))
        .then((r) => {
          if (!r.ok) text = undefined;
          return r;
        });
      return text;
    },
    async search(query) {
      const n = ++latest;
      const m = await loadMeta();
      if (closed || n !== latest) return { state: "stale" };
      if (!m.ok) return { state: "failed", reason: m.reason };
      const r = await ask<QueryResult>({ type: "search", query });
      if (closed || n !== latest) return { state: "stale" };
      return r.ok ? { state: "found", query, found: r.found, titlesOnly: r.titlesOnly } : { state: "failed", reason: r.reason };
    },
    close() {
      closed = true;
      worker?.terminate();
      // nobody will answer these now; each done() also ends its timer
      for (const { done } of waiting.values()) done({ ok: false, reason: "network" });
      waiting.clear();
    },
  };
}
