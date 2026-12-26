import { closed, cub, makeDraw, oval, pt } from '../../../src/art/kit';
import { INK } from '../../../src/art/palette';
import { makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';

/**
 * One feather of a peacock's train, laid along +x from its root: a pale quill,
 * loose bronze-green barbs raked forward along it, closing up round the eye at
 * its end: bronze, gold, copper, turquoise, and the indigo heart, every ring
 * built of barbs, as a real one is.
 */
export interface Feather {
  readonly canvas: HTMLCanvasElement;
  readonly length: number;
  readonly width: number;
  readonly res: number;
}
const RES = 1.5;
const BARBS = ['#2f6b3a', '#4d8a3c', '#7f9a34', '#1f7f62', '#a08a34', '#2a8f7a', '#c2a548'] as const;
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length]!;

/** The eye's outline: an egg, its narrow end to the root. */
const egg = (c: Pt, rx: number, ry: number, n = 40): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return pt(c.x + Math.cos(a) * rx, c.y + Math.sin(a) * ry * (1 + 0.16 * Math.cos(a)));
  });

/** The indigo middle: a heart, its notch to the tip. */
const heart = (c: Pt, r: number): Pt[] =>
  Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const k = 1 - 0.34 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.42) ** 2));
    return pt(c.x + Math.cos(a) * r * k, c.y + Math.sin(a) * r * 1.12 * k);
  });

function barbs(pen: Pen, length: number, eye: Pt, scale: number, seed: number): void {
  const rng = createRng(seed);
  const reach = (x: number): number => scale * (13 + 27 * Math.min(1, Math.max(0, x / length)) ** 1.6);
  for (let x = length * 0.05; x < eye.x - 8 * scale; x += 3.1) {
    for (const s of [-1, 1]) {
      const r = reach(x) * (0.8 + 0.4 * rng());
      const lean = 0.85 + 0.35 * rng();
      const tip = pt(x + r * lean, s * r);
      const line = cub(pt(x, 0), pt(x + r * 0.35, s * r * 0.25), pt(x + r * 0.7, s * r * 0.75), tip, 6);
      pen.hair(line, 2.6, pick(BARBS, rng()), 0.9);
      if (rng() > 0.6) pen.hair(line.map((p) => pt(p.x + 1, p.y)), 0.7, rng() > 0.5 ? '#e0cf7a' : '#12343a', 0.6);
    }
  }
  // The fringe round the eye, fanning out from its middle.
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * Math.PI * 2;
    const [rx, ry] = [(52 + 9 * rng()) * scale, (47 + 9 * rng()) * scale];
    const from = pt(eye.x + Math.cos(a) * 26 * scale, eye.y + Math.sin(a) * 24 * scale);
    const to = pt(eye.x + Math.cos(a + 0.1) * rx, eye.y + Math.sin(a + 0.1 * Math.cos(a)) * ry);
    pen.hair([from, pt((from.x + to.x) / 2 + 2, (from.y + to.y) / 2), to], 3, pick(BARBS, rng()), 0.95);
  }
}

/** Fine barbs crossing a ring, fanned from the quill. */
function comb(pen: Pen, shape: readonly Pt[], c: Pt, r: number, colour: string, alpha: number): void {
  pen.clipped(shape, () => {
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * r * 0.15, c.y + Math.sin(a) * r * 0.15), pt(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)], 0.8, colour, alpha);
    }
  });
}

function paintEye(ctx: CanvasRenderingContext2D, pen: Pen, c: Pt, k: number): void {
  const ring = (rx: number, ry: number, dx: number, stops: readonly [string, string]): Pt[] => {
    const shape = egg(pt(c.x + dx * k, c.y), rx * k, ry * k);
    const g = ctx.createLinearGradient(c.x - rx * k, c.y - ry * k, c.x + rx * k, c.y + ry * k);
    g.addColorStop(0, stops[0]);
    g.addColorStop(1, stops[1]);
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.fill();
    ctx.restore();
    return shape;
  };
  const outer = ring(45, 39, 0, ['#a9b84a', '#4f8a3a']);
  comb(pen, outer, c, 48 * k, '#1f5a3a', 0.55);
  const gold = ring(39, 34, 0, ['#f0cf62', '#c08a2e']);
  comb(pen, gold, c, 42 * k, '#8a5a1e', 0.5);
  const copper = ring(33, 29, 1, ['#c9783a', '#8a4424']);
  comb(pen, copper, c, 36 * k, '#5a2716', 0.5);
  const blue = ring(23.5, 21.5, 4, ['#4fe0dc', '#138fb8']);
  comb(pen, blue, pt(c.x + 4 * k, c.y), 26 * k, '#0b5f8e', 0.45);
  const dark = heart(pt(c.x + 7 * k, c.y), 14 * k);
  pen.fill(dark, '#1c1f6e', 1);
  pen.crescent(dark, pt(3 * k, 3 * k), () => pen.fill(dark, '#4a55c8', 0.75));
  pen.stroke(closed(outer), 1.5, INK, 0.7, false);
  pen.stroke(closed(copper), 0.9, '#4a1f12', 0.6, false);
  pen.stroke(closed(blue), 0.9, '#0a3560', 0.7, false);
  pen.fill(oval(c.x - 4 * k, c.y - 11 * k, 6 * k, 2.6 * k, 14), '#dffcf4', 0.6);
}

export function bakeFeather(length: number, scale: number, seed: number): Feather {
  const width = 136 * scale;
  const { canvas, ctx } = makeCanvas(Math.ceil((length + 12) * RES), Math.ceil(width * RES));
  ctx.scale(RES, RES);
  ctx.translate(0, width / 2);
  const { pen } = makeDraw(ctx, seed, 0, 0);
  const eye = pt(length - 54 * scale, 0);
  // A soft dark web under the barbs, so feathers behind don't show through as noise.
  const web = [pt(length * 0.04, -4), ...cub(pt(length * 0.3, -9 * scale), pt(length * 0.6, -16 * scale), pt(eye.x - 60, -30 * scale), pt(eye.x, -42 * scale), 12),
    ...oval(eye.x, 0, 50 * scale, 43 * scale, 24).slice(18), ...oval(eye.x, 0, 50 * scale, 43 * scale, 24).slice(0, 7),
    ...cub(pt(eye.x, 42 * scale), pt(eye.x - 60, 30 * scale), pt(length * 0.6, 16 * scale), pt(length * 0.3, 9 * scale), 12), pt(length * 0.04, 4)];
  pen.fill(web, '#1c4a3c', 0.72);
  barbs(pen, length, eye, scale, seed * 7 + 3);
  paintEye(ctx, pen, eye, scale);
  const quill = Array.from({ length: 10 }, (_, i) => pt((i / 9) * (eye.x - 24 * scale), 0));
  pen.hair(quill, 5, INK, 0.5);
  pen.hair(quill, 2.8, '#efe2b0', 1);
  return { canvas, length: length + 12, width, res: RES };
}

/** A short scale-feather of the lower back: a rounded gold-green scallop with a dark edge. */
export function bakeScale(seed: number): Feather {
  const [length, width] = [60, 44];
  const res = 2;
  const { canvas, ctx } = makeCanvas((length + 6) * res, (width + 6) * res);
  ctx.scale(res, res);
  ctx.translate(0, width / 2 + 3);
  const { pen } = makeDraw(ctx, seed, 0, 0);
  const shape = [pt(0, -5), ...cub(pt(14, -16), pt(34, -24), pt(58, -18), pt(length, 0), 12), ...cub(pt(length, 0), pt(58, 18), pt(34, 24), pt(14, 16), 12), pt(0, 5)];
  const g = ctx.createLinearGradient(0, 0, length, 0);
  g.addColorStop(0, '#14523f');
  g.addColorStop(0.55, '#5e9a3c');
  g.addColorStop(0.85, '#d9bd4e');
  g.addColorStop(1, '#8a6a24');
  ctx.fillStyle = g;
  ctx.beginPath();
  shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.fill();
  comb(pen, shape, pt(0, 0), 62, '#173c2c', 0.4);
  pen.stroke(closed(shape), 1.6, INK, 0.85, false);
  return { canvas, length: length + 6, width: width + 6, res };
}
