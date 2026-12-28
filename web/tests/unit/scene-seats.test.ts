// The openers' pictures (components/scene/seats.ts): the manifest matches the files, and each is a crop of a drawing the
// site already has (scripts/images/seats.mjs), never a new image.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as seatsModule from "../../scripts/images/seats.mjs";
import { SEATS } from "../../src/components/scene/seats";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const script = seatsModule as any;

describe("the seat pictures", () => {
  it.each(["philosopher", "together", "developer"] as const)("%s: a WebP of at most 200 KB that the manifest describes", (mode) => {
    const buf = readFileSync(path.join(process.cwd(), "public", "media", "seats", `${mode}.webp`));
    expect(buf.subarray(8, 12).toString("latin1")).toBe("WEBP");
    expect(buf.length).toBeLessThanOrEqual(200 * 1024);
    expect(SEATS[mode]).toEqual(script.entry(mode, buf));
  });
  it("every seat is cut from a pose of the guide character", () => {
    for (const { from } of Object.values(script.SEATS) as { from: string }[]) expect(existsSync(path.join(process.cwd(), "public", "media", "character", `${from}.webp`))).toBe(true);
  });
});
