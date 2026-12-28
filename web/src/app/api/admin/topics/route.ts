import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { json, unavailable } from "@/lib/http";
import { guardTopicWrite, storeFailure } from "@/lib/topics/api";
import { createTopic, NewTopicInput } from "@/lib/topics/schema";
import { isTopicsWritable, newTopicId, readTopics, today, updateTopics } from "@/lib/topics/store";

export const dynamic = "force-dynamic";

/** The backlog (admin only). */
export async function GET() {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  try {
    const file = await readTopics();
    return json({ topics: file.topics, writable: isTopicsWritable() });
  } catch {
    return unavailable();
  }
}

/** Adds a topic. It always starts as a proposal (מוצע), last in its mode. */
export async function POST(req: Request) {
  const gate = await guardTopicWrite(req);
  if (gate instanceof Response) return gate;
  const parsed = NewTopicInput.safeParse(gate.body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const day = today();
  try {
    const topic = await updateTopics((file) => {
      const out = createTopic(file.topics, parsed.data, newTopicId(day), day);
      if (!out.ok) return { result: null };
      return { topics: out.topics, result: out.topic };
    });
    return json({ topic }, 201);
  } catch (e) {
    return storeFailure(e);
  }
}

export { otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
