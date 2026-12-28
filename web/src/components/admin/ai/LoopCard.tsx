import Link from "next/link";
import { heT } from "@/i18n/he";
import type { PipelineRun } from "@/lib/pipeline-runs/store";
import { aiT } from "./copy";
import Timeline from "./Timeline";
import { loopTimeline, waitingOn, type Loop } from "./loop-steps";

const runsT = heT("admin.runs");
const modeName = (m: string) => heT("modes")(m);

/** One loop (stage 1 + its stage 2): topic, mode, week, the seven steps, and the link to whatever waits for Yotam. */
export default function LoopCard({ loop, files, published }: { loop: Loop<PipelineRun>; files: ReadonlySet<string> | null; published: boolean }) {
  const lead = (loop.first ?? loop.second) as PipelineRun;
  const states = loopTimeline(loop, files, published);
  const waiting = waitingOn(states);
  const headingId = `loop-h-${loop.key}`;
  const tokens = (loop.first?.tokens ?? 0) + (loop.second?.tokens ?? 0);
  return (
    <article className="ai-card" aria-labelledby={headingId} data-loop={loop.key}>
      <h3 id={headingId}>
        <bdi>{lead.draftTitle || lead.topicTitle}</bdi>
      </h3>
      <p className="admin-hint">
        {modeName(lead.mode)} · {lead.week} · {aiT("runs.tokens", { n: tokens.toLocaleString("he-IL") })}
      </p>
      <Timeline states={states} topic={lead.topicTitle} id={`tl-${loop.key}`} />
      <ul className="ai-list">
        {[loop.first, loop.second].filter((r): r is PipelineRun => r !== null).map((r) => (
          <li key={r.id}>
            <Link href={`/admin/ai/runs/${r.id}/`}>{aiT("runs.stageRun", { stage: r.stage, id: r.id })}</Link> · {runsT(`status.${r.status}`)}
          </li>
        ))}
      </ul>
      {waiting ? (
        <p>
          <strong>{aiT("yourTurn")}: </strong>
          <Link href={`/admin/ai/runs/${waiting === "publish" ? loop.second?.id : loop.first?.id}/`}>
            {aiT(waiting === "publish" ? "approveDraftLink" : "approveOutlineLink", { topic: lead.topicTitle })}
          </Link>
        </p>
      ) : null}
    </article>
  );
}
