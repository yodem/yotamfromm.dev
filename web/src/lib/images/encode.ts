// WebP encoder with a size cap: crop to the site aspect (16:9), start at quality 82 (DESIGN: 80-85), step the quality
// down, then the width, until the file fits. Throws if even the floor does not fit.
import sharp from "sharp";

export interface EncodeOptions {
  width: number;
  height: number;
  capBytes: number;
}

export interface Encoded {
  buffer: Buffer;
  quality: number;
  width: number;
  height: number;
}

const QUALITIES = [82, 76, 70, 62, 54, 46];

export async function encodeWebpUnderCap(input: Buffer, opts: EncodeOptions): Promise<Encoded> {
  const ratio = opts.height / opts.width;
  for (const width of [opts.width, Math.round(opts.width * 0.8), Math.round(opts.width * 0.6)]) {
    const height = Math.round(width * ratio);
    const base = await sharp(input).resize(width, height, { fit: "cover", position: "attention" }).toBuffer();
    for (const quality of QUALITIES) {
      const buffer = await sharp(base).webp({ quality, effort: 5 }).toBuffer();
      if (buffer.length <= opts.capBytes) return { buffer, quality, width, height };
    }
  }
  throw new Error(`image does not fit under ${opts.capBytes} bytes even at the lowest quality and width`);
}
