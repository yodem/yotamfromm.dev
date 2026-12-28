import { otherMethod } from "@/lib/admin-guard";
import { json } from "@/lib/http";
import { guardTopicWrite, storeFailure } from "@/lib/topics/api";
import { applyPatch, PatchInput, type OpResult } from "@/lib/topics/schema";
import { updateTopics } from "@/lib/topics/store";

export const dynamic = "force-dynamic";

const ID = /^[a-z0-9][a-z0-9-]{0,80}$/;

/** Edits a topic: {action:"edit", fields}, {action:"status", status} (only allowed moves) or {action:"move", up|down}. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const gate = await guardTopicWrite(req);
  if (gate instanceof Response) return gate;
  const { id } = await ctx.params;
  if (!ID.test(id)) return json({ error: "not_found" }, 404);
  const parsed = PatchInput.safeParse(gate.body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  let out: OpResult;
  try {
    out = await updateTopics<OpResult>((file) => {
      const r = applyPatch(file.topics, id, parsed.data);
      if (!r.ok) return { result: r };
      return { topics: r.topics, result: r };
    });
  } catch (e) {
    return storeFailure(e);
  }
  if (!out.ok) return out.error === "not_found" ? json({ error: "not_found" }, 404) : json({ error: out.error }, 409);
  return json({ topic: out.topic });
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as POST, otherMethod as PUT, otherMethod as DELETE };
