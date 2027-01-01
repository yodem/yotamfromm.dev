// The search session: fetches, parses and indexes the two index files and answers queries. This file is the Web
// Worker's entry; client.ts also runs the same session on the page, in slices, when workers are not available.
import { Engine, type Facts, type Found, type MetaFile, type TextFile } from "./engine";

export type FailReason = "timeout" | "network" | "bad-file";
export type Failure = { ok: false; reason: FailReason };
export type MetaResult = { ok: true; pieces: Facts[] } | Failure;
export type TextResult = { ok: true } | Failure;
export type QueryResult = { ok: true; found: Found; titlesOnly: boolean } | Failure;

export type Request =
  | { id: number; type: "meta"; url: string }
  | { id: number; type: "text"; url: string }
  | { id: number; type: "search"; query: string };
export type Response = { id: number; result: MetaResult | TextResult | QueryResult };

export const TIMEOUT_MS = 20_000;
/** Bodies indexed between two pauses. */
const SLICE = 4;

export interface SessionOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

const pause = () => new Promise<void>((r) => setTimeout(r, 0));
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

async function load(url: string, options: SessionOptions): Promise<{ ok: true; data: unknown } | Failure> {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<Failure>((r) => {
    timer = setTimeout(() => {
      abort.abort();
      r({ ok: false, reason: "timeout" });
    }, options.timeoutMs ?? TIMEOUT_MS);
  });
  const get = async (): Promise<{ ok: true; data: unknown } | Failure> => {
    let body: string;
    try {
      const res = await (options.fetch ?? fetch)(url, { signal: abort.signal });
      if (!res.ok) return { ok: false, reason: "network" };
      body = await res.text();
    } catch {
      return { ok: false, reason: abort.signal.aborted ? "timeout" : "network" };
    }
    try {
      return { ok: true, data: JSON.parse(body) };
    } catch {
      return { ok: false, reason: "bad-file" };
    }
  };
  try {
    return await Promise.race([get(), late]);
  } finally {
    clearTimeout(timer);
  }
}

export function createSession(options: SessionOptions = {}) {
  let engine: Engine | undefined;

  async function meta(url: string): Promise<MetaResult> {
    const got = await load(url, options);
    if (!got.ok) return got;
    const file = got.data as MetaFile;
    try {
      if (file?.v !== 1 || !Array.isArray(file.pieces) || !file.pieces.length) return { ok: false, reason: "bad-file" };
      engine = new Engine(file.pieces);
    } catch {
      return { ok: false, reason: "bad-file" };
    }
    return { ok: true, pieces: file.pieces };
  }

  async function text(url: string): Promise<TextResult> {
    const got = await load(url, options);
    if (!got.ok) return got;
    const file = got.data as TextFile;
    const target = engine;
    if (!target || file?.v !== 1 || !isObject(file.text)) return { ok: false, reason: "bad-file" };
    try {
      for (let i = 0; i < target.size; i += SLICE) {
        target.indexText(file.text, i, i + SLICE);
        await pause(); // queries on titles are answered in between
      }
      target.commitText();
    } catch {
      return { ok: false, reason: "bad-file" };
    }
    return { ok: true };
  }

  function search(query: string): QueryResult {
    if (!engine) return { ok: false, reason: "bad-file" };
    return { ok: true, found: engine.search(query), titlesOnly: !engine.hasText };
  }

  return async function handle(req: Request): Promise<Response> {
    const result = req.type === "meta" ? await meta(req.url) : req.type === "text" ? await text(req.url) : search(req.query);
    return { id: req.id, result };
  };
}

// Only inside a worker: there is no window, and there is a global postMessage.
const scope = globalThis as unknown as {
  window?: unknown;
  WorkerGlobalScope?: unknown;
  postMessage(message: Response): void;
  addEventListener(type: "message", listener: (e: MessageEvent<Request>) => void): void;
};
if (typeof scope.window === "undefined" && typeof scope.WorkerGlobalScope !== "undefined") {
  const handle = createSession();
  scope.addEventListener("message", (e) => void handle(e.data).then((r) => scope.postMessage(r)));
}
