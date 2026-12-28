import { z } from "zod";
import topicData from "@/app/api/contact/topics.json";
import { MODES, type Mode } from "@/lib/schema";

/** The topic ids and the sides (modes) the contact form offers; both come from data (R-UX-31, R-TE-17). */
export const CONTACT_TOPICS: readonly { id: string; label: string }[] = topicData.topics;
const topicIds = CONTACT_TOPICS.map((t) => t.id);

// Explicit field allowlist; strict() rejects unknown keys. "website" is the honeypot and must stay empty.
const contact = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().max(200).pipe(z.email()),
    message: z.string().trim().min(5).max(4000),
    organisation: z.string().trim().max(150).optional(),
    // Optional so a form post without them still works; when present they must be one of the known values.
    topic: z.string().refine((v) => topicIds.includes(v)).optional(),
    mode: z.enum(MODES).optional(),
    website: z.string().max(200).optional(),
  })
  .strict();

export type ContactInput = { name: string; email: string; message: string; organisation?: string; topic?: string; mode?: Mode };

export function parseContact(input: unknown): { ok: true; value: ContactInput } | { ok: false; error: "invalid" | "spam" } {
  const r = contact.safeParse(input);
  if (!r.success) return { ok: false, error: "invalid" };
  if (r.data.website) return { ok: false, error: "spam" };
  const { website: _website, ...value } = r.data;
  void _website;
  return { ok: true, value: { ...value, organisation: value.organisation || undefined, topic: value.topic || undefined, mode: value.mode || undefined } };
}
