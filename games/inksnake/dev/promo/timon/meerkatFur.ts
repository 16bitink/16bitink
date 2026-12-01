import { type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';

/**
 * Hair helpers the meerkat is painted with (copied from the honey badger's
 * paint, badger/badgerPaint.ts, so this short stands alone): hairs combed
 * over a shape, and a broken fur edge along its outline.
 */
const BLACK = '#1a1819';

const bounds = (shape: readonly Pt[]): { x0: number; x1: number; y0: number; y1: number } => {
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

/** Hairs over a shape, combed along `angle(x, y)` (radians), `len` long, in weighted tones. */
export function hairs(
  d: Draw, shape: readonly Pt[], n: number, seed: number, len: number, angle: (x: number, y: number) => number,
  tones: readonly (readonly [string, number])[], width = 0.45,
): void {
  const { pen } = d;
  const rng = createRng(seed);
  const b = bounds(shape);
  const total = tones.reduce((s, [, w]) => s + w, 0);
  pen.clipped(shape, () => {
    for (let i = 0; i < n; i++) {
      const x = b.x0 + rng() * (b.x1 - b.x0);
      const y = b.y0 + rng() * (b.y1 - b.y0);
      const a = angle(x, y) + (rng() - 0.5) * 0.3;
      const l = len * (0.6 + rng() * 0.7);
      let r = rng() * total;
      const tone = tones.find(([, w]) => (r -= w) < 0)?.[0] ?? tones[0]![0];
      const mid = pt(x + Math.cos(a) * l * 0.5 + Math.sin(a) * l * 0.08, y + Math.sin(a) * l * 0.5 - Math.cos(a) * l * 0.08);
      pen.hair([pt(x, y), mid, pt(x + Math.cos(a) * l, y + Math.sin(a) * l)], width, tone, 0.55);
    }
  });
}

/** Short hairs breaking a shape's outline (between `from` and `to` along it), leaning back. */
export function furEdge(d: Draw, shape: readonly Pt[], n: number, len: number, seed: number, tone: string = BLACK, from = 0, to = 1): void {
  const { pen } = d;
  const rng = createRng(seed);
  const m = shape.length;
  let area = 0;
  for (let i = 0; i < m; i++) {
    const a = shape[i]!;
    const b = shape[(i + 1) % m]!;
    area += a.x * b.y - b.x * a.y;
  }
  const out = area > 0 ? -1 : 1;
  for (let k = 0; k < n; k++) {
    const i = Math.floor((from + rng() * (to - from)) * (m - 1));
    const a = shape[i]!;
    const b = shape[(i + 1) % m]!;
    const u = rng();
    const p = pt(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
    const tl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / tl) * out;
    const ny = ((b.x - a.x) / tl) * out;
    const l = len * (0.5 + rng() * 0.8);
    const dir = Math.atan2(ny, nx) + (Math.cos(Math.atan2(ny, nx)) > 0 ? 0.9 : -0.9) * 0.6 + (rng() - 0.5) * 0.5;
    const start = pt(p.x - nx * l * 0.5, p.y - ny * l * 0.5);
    const end = pt(start.x + Math.cos(dir) * l, start.y + Math.sin(dir) * l);
    pen.hair([start, pt((start.x + end.x) / 2 + nx * 0.6, (start.y + end.y) / 2 + ny * 0.6), end], 0.7 + rng() * 0.5, tone, 0.85);
  }
}
