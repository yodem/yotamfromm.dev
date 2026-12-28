// Shared loaders for the admin "AI" pages: the run table (round 5's store, read only here) and, per loop, the run
// folder's file names and whether the item it wrote is live.
import type { PipelineRun, RunStore } from "@/lib/pipeline-runs/store";
import { getRunStore } from "@/lib/pipeline-runs/store";
import { isItemPublished, readRunFolder } from "./data";
import { groupLoops, type Loop } from "./loop-steps";

export async function runStoreOrNull(): Promise<RunStore | null> {
  try {
    return await getRunStore();
  } catch {
    return null;
  }
}

export interface LoopView {
  loop: Loop<PipelineRun>;
  files: ReadonlySet<string> | null;
  published: boolean;
}

export async function loopViews(runs: readonly PipelineRun[], limit = 200): Promise<LoopView[]> {
  const loops = groupLoops(runs).slice(0, limit);
  return Promise.all(
    loops.map(async (loop) => {
      const lead = (loop.first ?? loop.second) as PipelineRun;
      const [folder, published] = await Promise.all([readRunFolder(lead.slug), isItemPublished(loop.second?.draftPath ?? null)]);
      return { loop, files: folder?.names ?? null, published };
    }),
  );
}
