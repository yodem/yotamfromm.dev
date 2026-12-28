// The stub step runner (WEEKLY_CLAUDE=stub, and every dry run): no model, no network, no cost. Each step writes the
// files the real /content step would, marked as stub text, so the whole job (caps, lock, stages, write-draft,
// thesis-check) runs end to end on the dev server. Nothing it writes is content: it never reaches web/content/items
// unless the run is not a dry run, and then only as status: draft.
import type { StepResult } from "./claude";
import type { JobFs, StepRunner } from "./job";

const STUB = "[stub]";

function thesisOf(file: string | null): string {
  const m = /<!-- thesis:start -->\n([\s\S]*?)\n<!-- thesis:end -->/.exec(file ?? "");
  return m ? m[1].trim() : "";
}

export function stubRunner(fs: JobFs, mode: (slug: string) => string, today: string, runsDir = "content-runs", tokensPerStep = 1_000): StepRunner {
  return async ({ name, slug }): Promise<StepResult> => {
    const dir = `${runsDir}/${slug}`;
    const ok: StepResult = { ok: true, tokens: tokensPerStep, costUsd: 0, text: `${STUB} ${name}` };
    switch (name) {
      case "research":
        fs.write(`${dir}/sources.md`, `# Sources ${STUB}\n\n- ${STUB} no source was searched in a stub run\n`);
        return ok;
      case "proposal":
        fs.write(`${dir}/thesis.proposed.md`, `# הצעת תזה (לא של יותם)\n\n${STUB} הצעת תזה לבדיקה בלבד.\n`);
        fs.write(`${dir}/outline.md`, `# Outline ${STUB}\n\n- [ ] ${STUB} טענה ראשונה (needs source)\n- [ ] ${STUB} טענה שנייה (needs source)\n`);
        return ok;
      case "evidence":
        fs.write(`${dir}/evidence.json`, "[]\n");
        fs.write(`${dir}/repos.json`, "[]\n");
        return ok;
      case "cite-check":
        // The parent runs verify-quotes and cite-pass (job.ts); the step only writes its report.
        fs.write(`${dir}/cite-report.json`, `{ "stub": true, "mode": ${JSON.stringify(mode(slug))} }\n`);
        return ok;
      case "draft": {
        const thesis = thesisOf(fs.read(`${dir}/thesis.md`));
        fs.write(`${dir}/draft.md`, `${thesis}\n\n${STUB} גוף הטיוטה לבדיקה בלבד.\n`);
        return ok;
      }
      case "label": {
        const meta = JSON.parse(fs.read(`${dir}/meta.json`) ?? "{}") as Record<string, unknown>;
        fs.write(
          `${dir}/meta.json`,
          `${JSON.stringify({ ...meta, category: "כללי", tags: [] }, null, 2)}\n`, // what /content label writes
        );
        return ok;
      }
      default:
        return ok; // image: no cover in a stub
    }
  };
}
