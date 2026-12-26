import { INK, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { type Ramp, rgb } from '../inky/colour';
import { glow, wash } from '../inky/paint';
import { spline } from '../octopus/geom';
import { VIDEO } from '../short';
import { ball, limb, penOf, pt, shape, speckle } from './ink';

/** The near ground of the reef shots and the ring: rocks, coral rubble, shell bits, his burrow, the ring's canvas and bell. */

const STONE: Ramp = [[26, 30, 40], [56, 64, 74], [98, 106, 108], [142, 146, 136], [190, 188, 166], [232, 226, 200]];
const CORALS: readonly Ramp[] = [
  [[70, 18, 34], [140, 40, 62], [204, 74, 88], [236, 120, 120], [250, 172, 158], [255, 220, 204]],
  [[78, 42, 10], [148, 88, 22], [210, 140, 44], [242, 186, 84], [252, 216, 136], [255, 240, 196]],
  [[34, 24, 70], [70, 54, 128], [116, 96, 184], [158, 142, 220], [198, 186, 242], [230, 224, 255]],
];

/** A lit boulder sitting on (x, y), rx wide each way, ry high. */
export function drawBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, seed: number, boil: number): void {
  const pen = penOf(ctx, 1200 + seed, boil, 1.4);
  const pts = Array.from({ length: 34 }, (_, i) => {
    const a = Math.PI * 0.94 + (i / 33) * Math.PI * 1.12;
    const q = 1 + 0.05 * Math.sin(a * 5 + seed) + 0.035 * Math.sin(a * 11 + seed * 2);
    return pt(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q);
  });
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.75, rx * 0.05, x, y - ry * 0.3, rx * 1.15);
  for (const [u, k] of [[0, 5], [0.25, 4], [0.55, 3], [0.8, 2], [1, 1]] as const) g.addColorStop(u, rgb(STONE[k]!));
  shape(ctx, pen, pts, g, 6, { below: y - ry * 0.55, gap: 14, angle: 0.55, alpha: 0.35 });
  pen.clipped(pts, () => {
    speckle(ctx, x, y - ry * 0.4, rx * 0.9, ry * 0.6, 40, 5, INK, 0.4, seed);
    pen.stroke(spline([pt(x + rx * 0.1, y - ry * 0.95), pt(x + rx * 0.2, y - ry * 0.6), pt(x + rx * 0.05, y - ry * 0.3)], 6), 4, INK, 0.6, false);
  });
}

/** A branching coral, rooted at (x, y), about `size` tall. */
export function drawCoral(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colour: number, seed: number, boil: number): void {
  const rng = createRng(1300 + seed);
  const ramp = CORALS[colour % CORALS.length]!;
  const grow = (from: Pt, angle: number, len: number, r: number, depth: number): void => {
    const to = pt(from.x + Math.cos(angle) * len, from.y + Math.sin(angle) * len);
    const bend = pt((from.x + to.x) / 2 + (rng() - 0.5) * len * 0.3, (from.y + to.y) / 2);
    if (depth > 0) for (const s of [-1, 1]) grow(pt(to.x, to.y), angle + s * (0.35 + rng() * 0.3), len * (0.66 + rng() * 0.14), r * 0.74, depth - 1);
    limb(ctx, spline([from, bend, to], 6), r, r * 0.82, ramp, 1310 + seed, boil, 4);
  };
  for (const a of [-2.05, -1.55, -1.05]) grow(pt(x, y), a + (rng() - 0.5) * 0.2, size * 0.42, size * 0.085, 2);
}

/** A broken scallop, lying on the ground. */
export function drawScallop(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, boil: number): void {
  const pen = penOf(ctx, 1400, boil, 0.9);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  const ribs = 9;
  const edge = Array.from({ length: ribs * 2 + 1 }, (_, i) => {
    const a = -Math.PI * 0.92 + (i / (ribs * 2)) * Math.PI * 0.84;
    const q = i % 2 ? 1.05 : 0.95;
    return pt(Math.cos(a) * r * q, Math.sin(a) * r * q);
  });
  shape(ctx, pen, [pt(0, 0), ...edge], ball(ctx, 0, -r * 0.4, r, CORALS[1]!), 5);
  for (let i = 2; i < edge.length - 1; i += 2) pen.hair([pt(0, 0), edge[i]!], 3.4, INK, 0.6);
  ctx.restore();
}

/** Rubble along the bottom of the frame, nearest the lens: boulders, coral, shells. `y` is where it starts. */
export function drawRubble(ctx: CanvasRenderingContext2D, y: number, seed: number, boil: number): void {
  const rng = createRng(1500 + seed);
  drawCoral(ctx, 70, y + 170, 330, seed, seed + 1, boil);
  drawCoral(ctx, 1010, y + 190, 350, seed + 1, seed + 2, boil);
  for (let i = 0; i < 5; i++) drawBoulder(ctx, 40 + i * 250 + rng() * 50, y + 250 + rng() * 50, 165 + rng() * 60, 110 + rng() * 70, seed * 7 + i, boil);
  drawScallop(ctx, 400 + seed * 60, y + 150, 92, 0.3, boil);
  drawCoral(ctx, 640 - seed * 40, y + 330, 260, seed + 2, seed + 3, boil);
  for (let i = 0; i < 4; i++) drawBoulder(ctx, -10 + i * 370 + rng() * 60, y + 470 + rng() * 40, 240 + rng() * 60, 170 + rng() * 60, seed * 11 + i + 20, boil);
}

/** The dark mouth of his burrow in the rock at the left, its middle at (x, y). The rock's near lip is drawn after him. */
export function drawBurrow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, boil: number): void {
  drawBoulder(ctx, x - r * 0.35, y + r * 2.2, r * 1.85, r * 3.9, 41, boil);
  const pen = penOf(ctx, 1600, boil, 1.2);
  const mouth = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    return pt(x + Math.cos(a) * r * (1 + 0.05 * Math.sin(a * 4)), y + Math.sin(a) * r * 0.98);
  });
  const g = ctx.createRadialGradient(x - r * 0.2, y, r * 0.2, x, y, r);
  g.addColorStop(0, '#05080f');
  g.addColorStop(1, '#1c2632');
  shape(ctx, pen, mouth, g, 8);
}

// ---------------------------------------------------------------- the ring

/** The ring's canvas from floorY down: boards of light, stains, a red apron along the near edge. */
export function drawCanvas(ctx: CanvasRenderingContext2D, floorY: number, boil: number): void {
  const pen = penOf(ctx, 1700, boil, 1.2);
  const { width: W, height: H } = VIDEO;
  const near = 1790;
  shape(ctx, pen, [pt(-80, floorY), pt(W + 80, floorY), pt(W + 80, near), pt(-80, near)], wash(ctx, 0, floorY, 0, near, [[0, '#f3e2bd'], [1, '#c79a72']]), 6);
  for (let i = -5; i <= 5; i++) pen.hair([pt(540 + i * 130, floorY), pt(540 + i * 230, near)], 4, '#7a4a3a', 0.45);
  for (const y of [floorY + 60, floorY + 150]) pen.hair([pt(-80, y), pt(W + 80, y)], 4, '#7a4a3a', 0.4);
  glow(ctx, 540, floorY + 40, 620, 90, [255, 246, 200], 0.6, 'lighter');
  shape(ctx, pen, [pt(-80, near), pt(W + 80, near), pt(W + 80, H + 80), pt(-80, H + 80)], wash(ctx, 0, near, 0, H, [[0, '#d0333a'], [1, '#6f1020']]), 7);
  for (let i = 0; i < 6; i++) {
    const star = Array.from({ length: 10 }, (_, k) => {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 ? 17 : 40;
      return pt(90 + i * 180 + Math.cos(a) * r, near + 66 + Math.sin(a) * r);
    });
    shape(ctx, pen, star, '#ffcf52', 4);
  }
}

/** The corner post with its pad, on the right, and the brass bell on it, shaking by `ring`. */
export function drawPost(ctx: CanvasRenderingContext2D, x: number, floorY: number, ring: number, boil: number): void {
  const pen = penOf(ctx, 1720, boil, 1);
  shape(ctx, pen, [pt(x - 34, 560), pt(x + 34, 560), pt(x + 34, floorY + 20), pt(x - 34, floorY + 20)], wash(ctx, x - 34, 0, x + 34, 0, [[0, '#e8edf0'], [0.5, '#98a4ae'], [1, '#4c5862']]), 6);
  shape(ctx, pen, [pt(x - 62, 860), pt(x + 62, 860), pt(x + 62, 1330), pt(x - 62, 1330)], wash(ctx, x - 62, 0, x + 62, 0, [[0, '#f0604c'], [0.5, '#c8282e'], [1, '#7a1220']]), 7, { below: 1000, gap: 14, angle: 0.5, alpha: 0.25 });
  ctx.save();
  ctx.translate(x - 6, 470);
  ctx.rotate(0.16 * ring);
  const dome = Array.from({ length: 26 }, (_, i) => pt(Math.cos(Math.PI + (i / 25) * Math.PI) * 92, 34 + Math.sin(Math.PI + (i / 25) * Math.PI) * 116));
  shape(ctx, pen, [...dome, pt(112, 60), pt(-112, 60)], ball(ctx, 0, -14, 128, CORALS[1]!), 6);
  pen.stroke([pt(-92, 34), pt(92, 34)], 4, INK, 0.7, false);
  shape(ctx, pen, Array.from({ length: 18 }, (_, i) => pt(ring * 26 + Math.cos((i / 18) * Math.PI * 2) * 22, 78 + Math.sin((i / 18) * Math.PI * 2) * 22)), '#7c5a1c', 5);
  ctx.restore();
  if (Math.abs(ring) > 0.12) for (const s of [-1, 1]) for (const k of [0, 1]) pen.stroke(spline([pt(x - 6 + s * (134 + k * 30), 410), pt(x - 6 + s * (150 + k * 34), 462), pt(x - 6 + s * (134 + k * 30), 514)], 5), 7, '#ffe07a', 1, false);
}

/** A pencil lying across the measuring table, tip at (x, y), pointing along `turn`. */
export function drawPencil(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, boil: number): void {
  const pen = penOf(ctx, 1740, boil, 0.9);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  shape(ctx, pen, [pt(0, 0), pt(-92, -34), pt(-92, 34)], '#f2d3a0', 5);
  shape(ctx, pen, [pt(0, 0), pt(-32, -12), pt(-32, 12)], INK, 3);
  shape(ctx, pen, [pt(-92, -34), pt(-900, -34), pt(-900, 34), pt(-92, 34)], wash(ctx, 0, -34, 0, 34, [[0, '#f8a24a'], [0.5, '#e2603c'], [1, '#9c3020']]), 6);
  for (const h of [-12, 12]) pen.hair([pt(-94, h), pt(-900, h)], 3.4, INK, 0.55);
  ctx.restore();
}
