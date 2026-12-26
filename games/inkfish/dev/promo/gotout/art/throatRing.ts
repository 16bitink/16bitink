import { INK, Pen, type Pt } from '../../../../src/art/pen';
import { ADRIAN, drawPaddler } from '../../kayak/people';
import { lerp } from '../../short';
import { dab, smoothLoop } from '../../seal/art/paint';
import { big } from '../../orcapod/ui';
import { H, W } from '../contract';
import { hatch, oval, washed } from './wash';

/**
 * Looking straight at the way down a humpback's throat: a wall of soft pink
 * folds with one round hole in it, a tape measure over it, and whatever is
 * trying to go in: a fist (it fits), a herring (it slips through), a man in
 * a kayak (no chance).
 */

export const RING: Pt = { x: 1110, y: 560 };

/** The pink wall, folds running in to the hole of radius `r`. */
export function drawThroatWall(ctx: CanvasRenderingContext2D, r: number, t: number, boil: number): void {
  const g = ctx.createRadialGradient(RING.x, RING.y, r * 0.8, RING.x, RING.y, 1250);
  g.addColorStop(0, '#d9675f');
  g.addColorStop(0.35, '#f09a86');
  g.addColorStop(0.75, '#d87a6c');
  g.addColorStop(1, '#8a3a44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  dab(ctx, 620, 160, 620, '255,226,190', 0.4);
  const pen = new Pen(ctx, 640 + boil * 977, 2);
  const n = 34;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.04 * Math.sin(i * 5.1);
    const breathe = 1 + 0.02 * Math.sin(t * 1.6 + i);
    const at = (d: number, k: number): Pt => ({ x: RING.x + Math.cos(a + k) * d * breathe, y: RING.y + Math.sin(a + k) * d * 0.96 * breathe });
    const from = r * 1.22;
    const to = 1300;
    const mid = lerp(from, to, 0.35);
    const w = 0.036;
    pen.fill([at(from, -w * 0.5), at(mid, -w), at(to, -w * 1.1), at(to, w * 0.2), at(mid, 0), at(from, 0)], '#a8434a', 0.34);
    pen.fill([at(from, 0.01), at(mid, 0.015), at(to, 0.02), at(to, w * 1.6), at(mid, w * 1.4), at(from, w)], '#ffd2bc', 0.3);
    pen.stroke([at(from, 0), at(mid, 0.012 * Math.sin(i)), at(to, 0)], 3.4, '#5d2230', 0.75, true);
    for (let k = 0; k < 4; k++) pen.hair([at(from + 60 + k * 110, 0.02), at(from + 90 + k * 110, 0.07)], 2, '#7c2c38', 0.45);
  }
  // The rim: a fat soft lip round the dark.
  washed(ctx, oval(RING.x, RING.y, r * 1.24, r * 1.2, 0, 48), [[0, '#ffc6ae'], [0.5, '#e87c70'], [1, '#a53f4b']], 5, boil);
  const hole = oval(RING.x, RING.y, r, r * 0.97, 0, 48);
  washed(ctx, hole, [[0, '#2c0b14'], [0.6, '#4a1620'], [1, '#6d2630']], 5, boil);
  hatch(ctx, hole, 0.5, 16, 0.35, 4, '#160408');
}

/** A tape-measure ring round the hole, drawn on by `drawn` 0 .. 1. */
export function drawTape(ctx: CanvasRenderingContext2D, r: number, drawn: number): void {
  if (drawn <= 0) return;
  ctx.save();
  ctx.translate(RING.x, RING.y);
  const from = -Math.PI / 2;
  const to = from + Math.PI * 2 * drawn;
  const arc = (radius: number, w: number, c: string): void => {
    ctx.beginPath();
    ctx.arc(0, 0, radius, from, to);
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  arc(r * 1.12, 40, INK);
  arc(r * 1.12, 32, '#ffd23a');
  ctx.strokeStyle = INK;
  const n = 60;
  for (let i = 0; i < n * drawn; i++) {
    const a = from + (i / n) * Math.PI * 2;
    const long = i % 5 === 0 ? 20 : 11;
    ctx.lineWidth = i % 5 === 0 ? 4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 1.12 + 15), Math.sin(a) * (r * 1.12 + 15));
    ctx.lineTo(Math.cos(a) * (r * 1.12 + 15 - long), Math.sin(a) * (r * 1.12 + 15 - long));
    ctx.stroke();
  }
  ctx.restore();
}

/** The hole's width, arrow to arrow, and its numbers. */
export function drawSpan(ctx: CanvasRenderingContext2D, r: number, a: number): void {
  if (a <= 0) return;
  const pen = new Pen(ctx, 31, 1);
  const y = RING.y;
  const x0 = RING.x - r * a;
  const x1 = RING.x + r * a;
  pen.stroke([{ x: x0, y }, { x: x1, y }], 15, INK, 1, false);
  pen.stroke([{ x: x0, y }, { x: x1, y }], 8, '#ffe55a', 1, false);
  for (const [x, d] of [[x0, 1], [x1, -1]] as const) {
    const head = [{ x, y }, { x: x + d * 40, y: y - 26 }, { x: x + d * 40, y: y + 26 }];
    pen.fill(head, '#ffe55a', 1);
    pen.stroke([...head, head[0]!], 5, INK, 1, false);
  }
}

/** A fist on its forearm, coming up from the lower right; the fist about 200 wide at k 1, knuckles at (0, 0). */
export function drawFist(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const SLEEVE = smoothLoop([{ x: 92, y: 190 }, { x: 215, y: 120 }, { x: 640, y: 560 }, { x: 440, y: 700 }], 8);
  const ARM = smoothLoop([{ x: 18, y: 92 }, { x: 98, y: 32 }, { x: 250, y: 180 }, { x: 160, y: 262 }], 8);
  const skin = [[0, '#f8d9b8'], [0.5, '#ecc09a'], [1, '#c58a66']] as const;
  washed(ctx, ARM, skin, 4.5, boil);
  washed(ctx, SLEEVE, [[0, '#4a72a4'], [0.5, '#2e4c6e'], [1, '#1b2f48']], 5, boil);
  hatch(ctx, SLEEVE, 0.9, 13, 0.4, 7);
  const PALM = smoothLoop([{ x: -100, y: -46 }, { x: -60, y: -84 }, { x: 30, y: -92 }, { x: 92, y: -58 }, { x: 108, y: 10 }, { x: 84, y: 74 }, { x: 10, y: 98 }, { x: -72, y: 84 }, { x: -106, y: 26 }], 8);
  washed(ctx, PALM, skin, 5, boil);
  hatch(ctx, PALM, 0.8, 12, 0.18, 9, '#7d4a30', 0.55);
  // Four curled fingers, then the thumb across them.
  for (let i = 0; i < 4; i++) {
    const cx = -72 + i * 45;
    const cy = -18 - 12 * Math.sin((i / 3) * Math.PI) + i * 4;
    const f = smoothLoop([{ x: cx - 23, y: cy - 38 }, { x: cx, y: cy - 52 }, { x: cx + 23, y: cy - 36 }, { x: cx + 24, y: cy + 30 }, { x: cx, y: cy + 46 }, { x: cx - 22, y: cy + 30 }], 6);
    washed(ctx, f, skin, 4, boil);
    const pen = new Pen(ctx, 500 + i, 1);
    pen.hair([{ x: cx - 13, y: cy - 10 }, { x: cx, y: cy - 6 }, { x: cx + 14, y: cy - 10 }], 2.6, '#8a5238', 0.8);
  }
  const THUMB = smoothLoop([{ x: 98, y: 8 }, { x: 60, y: 26 }, { x: -20, y: 34 }, { x: -46, y: 52 }, { x: -26, y: 74 }, { x: 40, y: 76 }, { x: 92, y: 62 }], 8);
  washed(ctx, THUMB, skin, 4.5, boil);
  washed(ctx, smoothLoop([{ x: -40, y: 50 }, { x: -20, y: 42 }, { x: -8, y: 54 }, { x: -20, y: 68 }, { x: -36, y: 64 }], 5), [[0, '#fff0e4'], [1, '#f0c4ac']], 2.6, boil);
  ctx.restore();
}

/** Him, side-on across the hole, kayak and all: `bump` 0 .. 1 is the jolt of a bonk. */
export function drawTooBig(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, boil: number, bump: number, shrug: boolean): void {
  drawPaddler(ctx, { x, y, tilt: 0.02 * Math.sin(t * 3) + 0.1 * bump * Math.sin(t * 60), facing: 1, scale: k, stroke: 0, arms: shrug ? 'shrug' : 'flail', face: shrug ? 'sheepish' : 'shock' }, ADRIAN, boil, t, 11);
}

export const label = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, pop: number, rot = 0): void => big(ctx, text, x, y, size, fill, Math.min(1, pop), rot, 1500, pop);
