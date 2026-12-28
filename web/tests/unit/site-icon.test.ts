// r8 G2 (F289, R-VI-17): one source SVG (public/icon.svg); the PNG sizes are rendered from it; the manifest lists 192 and 512;
// the header mark uses the same file. The `rel=icon` links on sampled routes are checked by the integrate stage.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteMark, { SITE_MARK_SRC } from "../../src/components/SiteMark";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import * as iconModule from "../../scripts/images/icon.mjs";

const manifest = () => JSON.parse(readFileSync(path.join(process.cwd(), "src", "app", "manifest.webmanifest"), "utf8")) as { name: string; icons: { src: string; sizes: string; type: string }[] };
const pub = (f: string) => path.join(process.cwd(), "public", f);
const png = (f: string) => {
  const b = readFileSync(pub(f));
  expect(b.subarray(1, 4).toString("latin1")).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

describe("the site icon", () => {
  it("the source is one SVG with no text (readable at 16 px, no font dependency)", () => {
    const svg = readFileSync(pub("icon.svg"), "utf8");
    expect(svg).toMatch(/^<svg[^>]+viewBox="0 0 32 32"/);
    expect(svg).not.toMatch(/<text/);
  });
  it("every output of icon.mjs exists at its size", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const { file, size } of (iconModule as any).ICON_OUTPUTS as { file: string; size: number }[]) expect(png(file.replace(/^public\//, ""))).toEqual({ w: size, h: size });
  });
  it("the manifest lists the 192 and 512 icons, and they exist", () => {
    const icons = manifest().icons;
    for (const size of ["192x192", "512x512"]) {
      const i = icons.find((x) => x.sizes === size);
      expect(i?.type).toBe("image/png");
      expect(png(i!.src.replace(/^\//, ""))).toEqual({ w: parseInt(size), h: parseInt(size) });
    }
  });
  it("the header mark is the same source file, decorative beside the name", () => {
    expect(SITE_MARK_SRC).toBe("/icon.svg");
    const html = renderToStaticMarkup(createElement(SiteMark));
    expect(html).toContain('src="/icon.svg"');
    expect(html).toContain('alt=""');
  });
});
