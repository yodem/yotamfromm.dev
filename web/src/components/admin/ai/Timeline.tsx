import { aiT } from "./copy";
import { LOOP_STEPS, type StepState } from "./loop-steps";

/** The seven steps of one loop as an ordered list: the state is text (never colour alone) and data-state styles it. */
/** Without `states` it is the legend: the steps in order, no state. */
export default function Timeline({ states, topic, id }: { states?: Record<(typeof LOOP_STEPS)[number], StepState>; topic: string; id: string }) {
  return (
    <ol className="ai-timeline" aria-label={aiT("timelineLabel", { topic })} id={id}>
      {LOOP_STEPS.map((step) => (
        <li key={step} data-state={states ? states[step] : "legend"} data-step={step}>
          <span className="ai-step-name">{aiT(`steps.${step}`)}</span>
          {states ? <span className="ai-step-state">{aiT(`stepStates.${states[step]}`)}</span> : null}
        </li>
      ))}
    </ol>
  );
}
