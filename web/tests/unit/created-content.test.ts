// The creation dates in the committed content: the plan's table (docs/plans/2027-01-01-order-and-sort.md) for projects,
// essays and the undated series posts; estimates are marked, and nothing else is.
import { describe, expect, it } from "vitest";
import { createdOf } from "@/lib/created";
import { getItems } from "@/lib/items";

const all = getItems({ includeDrafts: true });
const item = (key: string) => all.find((i) => `${i.mode}/${i.slug}` === key)!;

const DATED: Record<string, string> = {
  "developer/yotamfromm-dev": "2026-10-25",
  "developer/video-studio": "2026-08-30",
  "developer/orchestration": "2026-08-27",
  "developer/academic-writer": "2026-03-06",
  "developer/agentic-label-engineering": "2026-09-20",
  "developer/learn-toolkit": "2026-03-17",
  "developer/anki": "2026-01-11",
  "developer/jewish-philosophy": "2025-07-04",
  "developer/maagarim-reader": "2026-08-27",
  "developer/nli-newspapers-mcp": "2026-05-11",
  "philosopher/fact-and-baggage-after-simchat-torah-massacre": "2026-10-02",
  "philosopher/from-another-place-esther-4-14": "2026-07-02",
  "philosopher/religious-progress-kant-hermann-cohen": "2026-02-17",
  "philosopher/nietzsche-between-man-and-his-fellow": "2025-08-25",
  "philosopher/abraham-hegel-kierkegaard": "2025-08-15",
  "philosopher/qumran-halakha-and-philosophy": "2025-07-22",
  "philosopher/shomer-emunim-analysis": "2025-07-31",
  "philosopher/shadal-on-genesis-1": "2025-05-08",
  "philosopher/vayeshev-philo-joseph-statesman": "2026-12-03",
};

// yahadutechnologia 10 to 29, in series order
const ESTIMATED = [
  "2025-02-15", "2025-04-11", "2025-05-15", "2025-06-15", "2025-07-01", "2025-07-15", "2025-08-01", "2025-08-15", "2025-09-10", "2025-09-30",
  "2025-10-15", "2025-10-30", "2025-11-11", "2025-12-15", "2026-03-18", "2026-03-31", "2026-05-01", "2026-05-20", "2026-08-13", "2026-09-18",
];

describe("creation dates in the content", () => {
  it("items whose creation date differs have it", () => {
    for (const [key, day] of Object.entries(DATED)) expect(item(key)?.createdAt, key).toBe(day);
  });

  it("every project has its own creation date", () => {
    for (const i of all.filter((x) => x.type === "project")) expect(i.createdAt, i.slug).toBeTruthy();
  });

  it("the estimated posts are marked, publishedAt carries the same estimate, and the source note says so", () => {
    ESTIMATED.forEach((day, n) => {
      const i = item(`together/yahadutechnologia-${n + 10}`);
      expect(i, i.slug).toMatchObject({ createdAt: day, publishedAt: day, createdApprox: true });
      expect(i.source?.note, i.slug).toMatch(/date estimated from the text and the series order/);
      expect(i.source?.note, i.slug).not.toMatch(/date-from-drive-modified/);
    });
    expect(all.filter((i) => i.createdApprox)).toHaveLength(ESTIMATED.length);
  });

  it("the estimates keep the series order", () => {
    const parts = all.filter((i) => i.series?.slug === "yahadutechnologia").sort((a, b) => a.series!.order - b.series!.order);
    const days = parts.map(createdOf);
    expect(days).toEqual([...days].sort());
  });
});
