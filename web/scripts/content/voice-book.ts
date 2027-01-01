// voice/<mode>.md are copies: Yotam's one voice is a Trove book in plain pages, which only the trove:book-writer agent writes.
// `pipeline.mjs voice-pull` builds each file from the pages that its kind of piece needs, the shared ground first. The files stay in
// the repo because the admin page shows them, the weekly job reads them and CI has no Trove.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

export const VOICE_BOOK = "cmueh5b770twep80i9ivuhuh9";
const PREFIX = "Voice · ";
const GROUND = "Shared ground";
export const KIND_PAGES = {
  philosopher: ["Hebrew posts", "Facebook and LinkedIn"],
  together: ["Hebrew posts", "Facebook and LinkedIn"],
  developer: ["English developer posts", "Facebook and LinkedIn"],
} as const;
export type VoiceMode = keyof typeof KIND_PAGES;
export const VOICE_MODES = Object.keys(KIND_PAGES) as VoiceMode[];
export const COPY_NOTE = "A copy of the voice book in Trove. Do not edit it here";

const digest = (text: string): string => createHash("sha256").update(text).digest("hex").slice(0, 16);

/** The pages of the book by title, without their title and load line. */
export function voicePages(book: string): Map<string, string> {
  const pages = new Map<string, string>();
  for (const chunk of book.split(/^# /m).slice(1)) {
    const end = chunk.indexOf("\n");
    const title = chunk.slice(0, end).trim();
    if (title.startsWith(PREFIX)) pages.set(title.slice(PREFIX.length), chunk.slice(end).replace(/^\s*> Load this page when:.*\n/, "").trim());
  }
  return pages;
}

/** One voice file. Throws when a page is missing, so a half-read book never replaces a good copy. */
export function voiceFile(mode: VoiceMode, book: string): string {
  const pages = voicePages(book);
  const part = (title: string): string => {
    const body = pages.get(title);
    if (!body) throw new Error(`the voice book has no page "${PREFIX}${title}"`);
    return `## ${title}\n\n${body.replace(/^(#{2,5}) /gm, "#$1 ")}`;
  };
  const parts = [GROUND, ...KIND_PAGES[mode]].map(part).join("\n\n") + "\n";
  return [
    `# Voice: ${mode}`,
    `> ${COPY_NOTE}: change the book through the \`trove:book-writer\` agent, then run\n> \`node web/scripts/content/pipeline.mjs voice-pull\`. Where a later part differs from "${GROUND}", the later part wins.\n> Digest: ${digest(parts)}`,
    parts,
  ].join("\n\n");
}

/** Is voice/<mode>.md a full copy of the voice book? /content draft refuses to draft in a mode without one. */
export interface VoiceCheck {
  populated: boolean;
  reasons: Array<"missing" | "not_a_copy_of_the_voice_book" | "missing_part" | "changed_by_hand">;
}

export function checkVoiceProfile(mode: VoiceMode, md: string | undefined): VoiceCheck {
  if (md === undefined) return { populated: false, reasons: ["missing"] };
  const reasons: VoiceCheck["reasons"] = [];
  if (!md.includes(COPY_NOTE)) reasons.push("not_a_copy_of_the_voice_book");
  if (["Shared ground", ...KIND_PAGES[mode]].some((title) => !new RegExp(`^## ${title}\\n+\\S`, "m").test(md))) reasons.push("missing_part");
  const [, said, parts] = /^> Digest: ([0-9a-f]{16})\n\n([\s\S]*)$/m.exec(md) ?? [];
  if (!reasons.length && (!said || said !== digest(parts))) reasons.push("changed_by_hand");
  return { populated: reasons.length === 0, reasons };
}

type Run = (args: string[]) => string;
type Read = { items?: Array<{ pageCount?: number; next?: unknown; pages?: Array<{ pageNum: number; content: string; part?: number; parts?: number }> }> };
const trove: Run = (args) => execFileSync("trove", args, { encoding: "utf8", timeout: 60_000 });

/** The whole book as text. A long page comes in parts, and the parts follow each other under `next`. */
export function readVoiceBook(run: Run = trove): string {
  const texts = new Map<number, string>();
  let count = Infinity;
  for (let page = 1; page <= count; page += 1) {
    for (let part: number | undefined = 1; part; ) {
      const args: string[] = ["items", "read", VOICE_BOOK, "--pages", String(page), ...(part > 1 ? ["--part", String(part)] : []), "--json", "--no-session"];
      const item = (JSON.parse(run(args)) as Read).items?.[0];
      const got = item?.pages?.find((p) => p.pageNum === page);
      if (!item || !got || typeof item.pageCount !== "number") throw new Error(`page ${page} of the voice book could not be read`);
      count = item.pageCount;
      texts.set(page, (texts.get(page) ?? "") + got.content);
      const parts = got.parts ?? 1;
      if ((got.part ?? 1) !== part || part > parts) throw new Error(`page ${page} of the voice book came in the wrong part`);
      part = part < parts ? part + 1 : undefined;
    }
  }
  return [...texts.values()].join("\n");
}
