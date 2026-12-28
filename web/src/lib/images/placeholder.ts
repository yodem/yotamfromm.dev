// The deterministic placeholder provider: an abstract SVG drawn from the slug (FNV-1a seed, no network, no text).
// It stands in until Codex or Yotam makes the real cover, and is what runs when Codex is unavailable.
import type { ImagePalette } from "./palette";

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function placeholderSvg(slug: string, p: ImagePalette, size: { width: number; height: number }): string {
  const { width: W, height: H } = size;
  const rand = rng(fnv1a(slug));
  const between = (a: number, b: number) => a + (b - a) * rand();
  // The subject sits in the left two thirds; the right third stays quiet (RTL title side).
  const cx = r1(between(W * 0.22, W * 0.5));
  const cy = r1(between(H * 0.35, H * 0.62));
  const R = r1(between(H * 0.22, H * 0.34));
  const bandY = r1(between(H * 0.55, H * 0.8));
  const bandH = r1(between(H * 0.08, H * 0.16));
  const tilt = r1(between(-8, 8));
  const shapes: string[] = [
    `<rect width="${W}" height="${H}" fill="${p.paper}"/>`,
    `<rect x="0" y="${bandY}" width="${r1(W * 0.72)}" height="${bandH}" fill="${p.surface}"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${p.accent}"/>`,
    `<rect x="${r1(cx - R * 0.2)}" y="${r1(cy - R * 1.1)}" width="${r1(R * 1.3)}" height="${r1(R * 1.6)}" fill="${p.accent2}" opacity="0.88" transform="rotate(${tilt} ${cx} ${cy})"/>`,
  ];
  if (p.terminal) {
    const tw = r1(between(W * 0.14, W * 0.22));
    const th = r1(tw * 0.62);
    shapes.push(`<rect x="${r1(cx + R * 0.6)}" y="${r1(cy + R * 0.25)}" width="${tw}" height="${th}" rx="10" fill="${p.terminal}"/>`);
  }
  // The binding thread: one stitched line across the subject.
  const x1 = r1(between(W * 0.05, W * 0.15));
  const x2 = r1(between(W * 0.6, W * 0.7));
  const y = r1(cy + between(-R * 0.4, R * 0.4));
  shapes.push(
    `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${r1(y + between(-20, 20))}" stroke="${p.thread}" stroke-width="6" stroke-dasharray="18 12" stroke-linecap="round"/>`,
  );
  for (let i = 0; i < 5; i++) {
    shapes.push(`<circle cx="${r1(between(W * 0.05, W * 0.68))}" cy="${r1(between(H * 0.08, H * 0.92))}" r="${r1(between(4, 10))}" fill="${p.ink}" opacity="0.5"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${shapes.join("")}</svg>`;
}
