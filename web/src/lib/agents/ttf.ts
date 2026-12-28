// Just enough of a TrueType reader for the PDF export (r6 G27): units per em, the vertical metrics, advance widths
// and the Unicode → glyph map (cmap formats 4 and 12). The font is embedded whole, so nothing is subset or rewritten.

export interface TtfFont {
  bytes: Uint8Array;
  unitsPerEm: number;
  ascender: number;
  descender: number;
  capHeight: number;
  bbox: [number, number, number, number];
  numGlyphs: number;
  /** Advance width of a glyph, in font units. */
  advance(gid: number): number;
  /** Glyph id for a code point (0 = .notdef). */
  glyph(cp: number): number;
}

export function parseTtf(input: Uint8Array): TtfFont {
  const bytes = input;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o: number) => dv.getUint16(o);
  const i16 = (o: number) => dv.getInt16(o);
  const u32 = (o: number) => dv.getUint32(o);
  const numTables = u16(4);
  const tables = new Map<string, { off: number; len: number }>();
  for (let i = 0; i < numTables; i++) {
    const r = 12 + i * 16;
    const tag = String.fromCharCode(bytes[r], bytes[r + 1], bytes[r + 2], bytes[r + 3]);
    tables.set(tag, { off: u32(r + 8), len: u32(r + 12) });
  }
  const t = (tag: string) => {
    const x = tables.get(tag);
    if (!x) throw new Error(`ttf: no ${tag} table`);
    return x.off;
  };
  const head = t("head");
  const unitsPerEm = u16(head + 18);
  const bbox: [number, number, number, number] = [i16(head + 36), i16(head + 38), i16(head + 40), i16(head + 42)];
  const hhea = t("hhea");
  const ascender = i16(hhea + 4);
  const descender = i16(hhea + 6);
  const numHMetrics = u16(hhea + 34);
  const numGlyphs = u16(t("maxp") + 4);
  const hmtx = t("hmtx");
  let capHeight = ascender;
  const os2 = tables.get("OS/2");
  if (os2 && u16(os2.off) >= 2 && os2.len >= 90) capHeight = i16(os2.off + 88);

  const advance = (gid: number) => u16(hmtx + 4 * Math.min(gid, numHMetrics - 1));

  // cmap: prefer (3,10) format 12, then (3,1) / (0,x) format 4.
  const cmap = t("cmap");
  const subtables: { pid: number; eid: number; off: number; fmt: number }[] = [];
  for (let i = 0; i < u16(cmap + 2); i++) {
    const r = cmap + 4 + i * 8;
    const off = cmap + u32(r + 4);
    subtables.push({ pid: u16(r), eid: u16(r + 2), off, fmt: u16(off) });
  }
  const f12 = subtables.find((s) => s.fmt === 12);
  const f4 = subtables.find((s) => s.fmt === 4 && (s.pid === 3 || s.pid === 0));
  const cache = new Map<number, number>();
  const glyph = (cp: number): number => {
    const hit = cache.get(cp);
    if (hit != null) return hit;
    let g = 0;
    if (f12) {
      const n = u32(f12.off + 12);
      for (let i = 0; i < n; i++) {
        const r = f12.off + 16 + i * 12;
        const start = u32(r);
        const end = u32(r + 4);
        if (cp >= start && cp <= end) {
          g = u32(r + 8) + (cp - start);
          break;
        }
      }
    } else if (f4 && cp <= 0xffff) {
      const o = f4.off;
      const segX2 = u16(o + 6);
      const ends = o + 14;
      const starts = ends + segX2 + 2;
      const deltas = starts + segX2;
      const ranges = deltas + segX2;
      for (let i = 0; i < segX2 / 2; i++) {
        const end = u16(ends + i * 2);
        if (cp > end) continue;
        const start = u16(starts + i * 2);
        if (cp < start) break;
        const delta = i16(deltas + i * 2);
        const ro = u16(ranges + i * 2);
        if (ro === 0) g = (cp + delta) & 0xffff;
        else {
          const gi = u16(ranges + i * 2 + ro + (cp - start) * 2);
          g = gi === 0 ? 0 : (gi + delta) & 0xffff;
        }
        break;
      }
    }
    cache.set(cp, g);
    return g;
  };
  return { bytes, unitsPerEm, ascender, descender, capHeight, bbox, numGlyphs, advance, glyph };
}
