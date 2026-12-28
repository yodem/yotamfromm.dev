// Ends an admin action: sends the buffered changes as one commit and turns a failure into the response fields the
// routes share. Never carries an error message (it could name a path or an upstream status).
import { ContentStoreError, type BufferedStore } from "@/lib/content-store";

export type FlushOutcome = { ok: true; commit?: { sha: string; url: string } } | { ok: false; error: "conflict" | "write"; status: 409 | 500 };

export async function flushStore(store: BufferedStore, message: string): Promise<FlushOutcome> {
  try {
    const r = await store.flush(message);
    return { ok: true, commit: r.commit };
  } catch (e) {
    return e instanceof ContentStoreError && e.code === "conflict" ? { ok: false, error: "conflict", status: 409 } : { ok: false, error: "write", status: 500 };
  }
}
