// Zod schemas for the CMS collections that are not content items (G23). Items use ContentItem (lib/schema.ts) and
// topics use Topic (lib/topics/schema.ts). Pure: no fs, no next/*, safe to import from client components.
import { z } from "zod";
import { MODES } from "@/lib/schema";

/** A controlled category (content/labels.json `categories.<slug>`). */
export const CategoryLabel = z
  .object({ he: z.string().min(1), modes: z.array(z.enum(MODES)).min(1), scope: z.string().optional() })
  .passthrough();
export type CategoryLabel = z.infer<typeof CategoryLabel>;

/** A controlled series (content/labels.json `series.<slug>`). */
export const SeriesLabel = z
  .object({ he: z.string().min(1), mode: z.enum(MODES), basis: z.string().optional() })
  .passthrough();
export type SeriesLabel = z.infer<typeof SeriesLabel>;

/** A tag is derived from the items that carry it; it has no file of its own. */
export const TagEntry = z.object({ tag: z.string().min(1), count: z.number().int().min(0) });
export type TagEntry = z.infer<typeof TagEntry>;

/** One CV fact (content/cv-facts.json `facts[]`). `flags` say what Yotam must check before it is published. */
export const CvFact = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,80}$/),
    text: z.string().min(1),
    /** The English rendering of `text` that /developer/cv/ and its PDF show (r12); absent = the Hebrew `text` is shown. */
    textEn: z.string().min(1).optional(),
    status: z.enum(["draft", "published"]),
    cv: z.string().min(1),
    source: z.object({ fileId: z.string().optional(), section: z.string().optional() }).passthrough().optional(),
    original: z.string().optional(),
    flags: z.array(z.string()).default([]),
  })
  .passthrough();
export type CvFact = z.infer<typeof CvFact>;

/** CV flags that keep a fact out of every bulk publish (G25): each such fact is published alone, after a check. */
export const CV_HOLD_FLAGS = ["number-needs-check", "title-needs-check", "source-disputed", "impact-claim-needs-check"] as const;
export const cvFactHeld = (flags: readonly string[]): boolean =>
  flags.some((f) => (CV_HOLD_FLAGS as readonly string[]).includes(f) || f.startsWith("person-name:"));
