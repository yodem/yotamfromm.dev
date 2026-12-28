// Is voice/<mode>.md a usable voice profile or a stub? Adapted from academic-writer's stub definition
// (plugins/academic-writer/skills/voice/references/stub-definition.md): a profile is real when at least one
// section has content past the placeholder and, here in addition, it quotes at least three exemplars, each
// with its source. /content draft refuses to draft in a mode whose profile is a stub.

export interface VoiceCheck {
  populated: boolean;
  reasons: Array<"missing" | "all_sections_empty" | "below_minimum_content" | "too_few_sourced_exemplars">;
  exemplars: number;
}

export const MIN_EXEMPLARS = 3;
const MIN_WORDS = 20;

export function checkVoiceProfile(md: string | undefined): VoiceCheck {
  if (md === undefined) return { populated: false, reasons: ["missing"], exemplars: 0 };
  const reasons: VoiceCheck["reasons"] = [];
  const bodies = md
    .split(/^## /m)
    .slice(1)
    .map((s) => s.split("\n").slice(1).join("\n"))
    .map((b) => b.replace(/_Empty\._/g, "").replace(/<!--[\s\S]*?-->/g, "").trim());
  if (!bodies.some(Boolean)) reasons.push("all_sections_empty");
  else if (bodies.join(" ").split(/\s+/).filter(Boolean).length < MIN_WORDS) reasons.push("below_minimum_content");
  const exemplars = (md.match(/^- .*\(source: [^)\s]+[^)]*\)\s*$/gm) ?? []).length;
  if (exemplars < MIN_EXEMPLARS) reasons.push("too_few_sourced_exemplars");
  return { populated: reasons.length === 0, reasons, exemplars };
}
