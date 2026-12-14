import { createRng } from '../../../src/logic/rng';
import { CORN } from '../../../src/art/snakes/corn';
import { glaze, periodicLine, scaleRows } from '../../../src/art/snakes/cornPaint';
import type { Draw } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import { Pen, type Pt, withScratch } from '../../../src/art/pen';
import { SNAKE_W, stripLength, type SnakeArt } from '../../../src/art/types';
import { rgba } from '../../../src/art/wash';

/**
 * The coastal carpet python's skin seen side on (powerline/rockArt.ts's
 * strip, re-patterned), for the strip laid along a body (sprites.ts
 * drawBody): the back at the strip's top edge (lit), the belly at its
 * bottom. A dark olive-brown ground; along the back irregular cream-tan
 * blotches rimmed in black, some reaching down the flank to join the
 * smaller pale flank blotches, so the dark ground between them reads as a
 * net (the "carpet"); dark flecks low on the flank; a cream-yellow belly;
 * small scales and a faint sheen. Not a reticulated net of thin lines, nor
 * the Burmese giraffe saddles.
 */
export const CARPET = {
  ground: '#5d4c2b', groundLit: '#7a6739', groundDeep: '#33281a', low: '#4a3b22', deep: '#2a2114',
  pale: '#d4bf84', paleLit: '#e8d8a2', paleDeep: '#a99256', edge: '#110c06',
  belly: '#e6dba8', bellyLine: '#a2945e', sheen: '#d2d8c8', line: '#15100a',
} as const;

const PERIOD = 120;
const UNITS = 3;
const STEP = PERIOD / UNITS;
const mod = (i: number, n: number): number => ((i % n) + n) % n;

function crossWash(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, 0, SNAKE_W);
  g.addColorStop(0, CARPET.groundLit);
  g.addColorStop(0.3, CARPET.ground);
  g.addColorStop(0.62, CARPET.low);
  g.addColorStop(0.86, CARPET.groundDeep);
  g.addColorStop(1, CARPET.deep);
  return g;
}

/** A soft, lumpy blotch: a rounded box (centre, half width, half height) with wobbled sides. */
function blotch(cx: number, cy: number, hw: number, hh: number, seed: number, n = 28): Pt[] {
  const rng = createRng(seed);
  const bumps = [rng(), rng(), rng(), rng(), rng()];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // A squarish superellipse, nudged in and out.
    const sq = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.62;
    const k = 1 + 0.2 * Math.sin(a * 2 + bumps[0]! * 6) + 0.14 * Math.sin(a * 3 + bumps[1]! * 6) + 0.08 * Math.sin(a * 7 + bumps[2]! * 6);
    return { x: cx + sq(c) * hw * k, y: cy + sq(s) * hh * k };
  });
}

function rim(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour: string, alpha: number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(colour, alpha);
  ctx.lineWidth = w;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** A pale blotch: cream-tan, lit along its top, a soft dark heart-fleck or two, rimmed in black with a thin brown halo outside. */
function paleBlotch(ctx: CanvasRenderingContext2D, pen: Pen, shape: readonly Pt[], cx: number, cy: number, hw: number, hh: number, rng: () => number): void {
  rim(ctx, shape, 2.6, CARPET.groundDeep, 0.55);
  pen.fill(shape, CARPET.pale, 0.98);
  pen.clipped(shape, () => {
    glaze(ctx, cx - hw * 0.15, cy - hh * 0.55, hw * 0.75, hh * 0.5, 0, CARPET.paleLit, 0.75);
    glaze(ctx, cx + hw * 0.2, cy + hh * 0.7, hw * 0.8, hh * 0.45, 0, CARPET.paleDeep, 0.6);
    if (rng() < 0.6) glaze(ctx, cx + (rng() - 0.5) * hw, cy + (rng() - 0.3) * hh * 0.6, 1.4, 0.9, 0, CARPET.ground, 0.7);
  });
  rim(ctx, shape, 1.25, CARPET.edge, 0.95);
}

/**
 * One unit: a dorsal pale blotch, uneven in size and height; on two units in
 * three a pale bridge runs from it down the flank, so the dark ground between
 * reads as a net; a flank blotch in the gap after it; dark flecks low down.
 */
function paintUnit(ctx: CanvasRenderingContext2D, i: number, seed: number): void {
  const k = mod(i, UNITS);
  const rng = createRng(7100 + k * 41);
  const cx = i * STEP + STEP / 2 + (rng() - 0.5) * 5;
  const pen = new Pen(ctx, seed + k, 0.3);
  const hw = 7.5 + rng() * 3.5;
  const hh = 4.2 + rng() * 1.6;
  const cy = 5.6 + rng() * 1.2;
  let shape = blotch(cx, cy, hw, hh, 7200 + k);
  if (k !== 1) {
    // The bridge: the blotch's lower edge pulled down and back into a pale strap toward the flank.
    const lean = (rng() - 0.5) * 6;
    shape = shape.map((p) => {
      const below = Math.max(0, p.y - cy) / hh;
      const mid = Math.max(0, 1 - Math.abs(p.x - cx) / (hw * 0.9));
      return { x: p.x + lean * below * mid, y: p.y + 6.2 * below * mid * mid };
    });
  }
  paleBlotch(ctx, pen, shape, cx, cy, hw, hh, rng);
  // The flank blotch, lower and offset into the gap.
  const fx = cx + STEP / 2 + (rng() - 0.5) * 6;
  const fw = 4.2 + rng() * 2.2;
  const fy = 15.2 + rng() * 1.2;
  paleBlotch(ctx, pen, blotch(fx, fy, fw, 2.7 + rng() * 0.8, 7300 + k, 22), fx, fy, fw, 2.8, rng);
  // Small pale and dark flecks low on the flank.
  for (let j = 0; j < 3; j++) {
    const x = cx - 14 + j * 11 + (rng() - 0.5) * 4;
    pen.fill(blotch(x, 19.4 + rng() * 0.8, 1.2 + rng(), 0.8, 7400 + k * 4 + j, 12), j === 1 ? CARPET.paleDeep : CARPET.edge, 0.6);
  }
}

function paintBelly(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = CARPET.belly;
  ctx.fillRect(0, 20.8, PERIOD, SNAKE_W - 20.8);
  ctx.strokeStyle = rgba(CARPET.bellyLine, 0.75);
  ctx.lineWidth = 0.3;
  for (let x = 0; x <= PERIOD; x += 3.2) {
    ctx.beginPath();
    ctx.moveTo(x, 21);
    ctx.quadraticCurveTo(x + 0.9, 22.3, x + 0.3, 23.6);
    ctx.stroke();
  }
  const rng = createRng(7550);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = rgba(CARPET.groundDeep, 0.35 + 0.3 * rng());
    ctx.beginPath();
    ctx.arc(rng() * PERIOD, 21.6 + rng() * 2, 0.25 + rng() * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createLinearGradient(0, 20.8, 0, SNAKE_W);
  g.addColorStop(0, rgba(CARPET.deep, 0.25));
  g.addColorStop(0.4, rgba(CARPET.deep, 0));
  g.addColorStop(1, rgba(CARPET.deep, 0.35));
  ctx.fillStyle = g;
  ctx.fillRect(0, 20.8, PERIOD, SNAKE_W - 20.8);
  ctx.restore();
}

/** Light and shade over the pattern: the round of the body, a gloss band along the back. */
function modelOver(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, SNAKE_W);
  g.addColorStop(0, rgba(PAPER_FILL, 0.18));
  g.addColorStop(0.14, rgba(PAPER_FILL, 0.24));
  g.addColorStop(0.32, rgba(PAPER_FILL, 0));
  g.addColorStop(0.62, rgba(CARPET.deep, 0.08));
  g.addColorStop(0.84, rgba(CARPET.deep, 0.3));
  g.addColorStop(1, rgba(CARPET.deep, 0.15));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PERIOD, SNAKE_W);
  const s = ctx.createLinearGradient(0, 1.5, 0, 7);
  s.addColorStop(0, rgba(CARPET.sheen, 0));
  s.addColorStop(0.5, rgba(CARPET.sheen, 0.16));
  s.addColorStop(1, rgba(CARPET.sheen, 0));
  ctx.fillStyle = s;
  ctx.fillRect(0, 1.5, PERIOD, 5.5);
}

function grainDots(ctx: CanvasRenderingContext2D, seed: number): void {
  const rng = createRng(seed);
  for (let i = 0; i < 840; i++) {
    const x = rng() * PERIOD;
    const y = 1 + rng() * 22;
    ctx.fillStyle = rng() < 0.15 ? rgba(PAPER_FILL, 0.2) : rgba(CARPET.deep, 0.08 + 0.12 * rng());
    for (const k of [-PERIOD, 0, PERIOD]) {
      ctx.beginPath();
      ctx.arc(x + k, y, 0.18 + rng() * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintTile(ctx: CanvasRenderingContext2D, f: number): void {
  const boil = f * 1000;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0.4, PERIOD, SNAKE_W - 0.8);
  ctx.clip();
  ctx.fillStyle = PAPER_FILL;
  ctx.fillRect(0, 0, PERIOD, SNAKE_W);
  ctx.globalAlpha = 0.97;
  ctx.fillStyle = crossWash(ctx);
  ctx.fillRect(0, 0, PERIOD, SNAKE_W);
  ctx.globalAlpha = 1;
  for (let i = -1; i <= UNITS; i++) paintUnit(ctx, i, 7600 + boil);
  paintBelly(ctx);
  scaleRows(ctx, 0, PERIOD, 0, 2.4, 0.3, PERIOD);
  grainDots(ctx, 7700);
  modelOver(ctx);
  ctx.restore();
  periodicLine(ctx, PERIOD, -2, PERIOD + 2, 0.9, 0.55, CARPET.line, 0.95, 7800 + boil);
  periodicLine(ctx, PERIOD, -2, PERIOD + 2, SNAKE_W - 0.9, 0.7, CARPET.line, 1, 7900 + boil);
}

/** The strip with the back along its top edge (`under` false) or along its bottom edge (`under` true). */
const stripOf = (under: boolean) => (d: Draw, length: number): void => {
  const { ctx } = d.pen;
  const res = Math.abs(ctx.getTransform().a) || 1;
  withScratch(Math.round(PERIOD * res), Math.round(SNAKE_W * res), (tctx, tile) => {
    tctx.scale(res, res);
    if (under) {
      tctx.translate(0, SNAKE_W);
      tctx.scale(1, -1);
    }
    paintTile(tctx, d.f);
    for (let x = 0; x < Math.min(length, stripLength(PERIOD)); x += PERIOD) ctx.drawImage(tile, x, 0, PERIOD, SNAKE_W);
  });
};

/** For bakeStrip: a body whose head is on the right wants the back on the strip's top edge, one whose head is on the left the bottom. */
export const CARPET_HEAD_RIGHT: SnakeArt = { ...CORN, period: PERIOD, drawStrip: stripOf(false) };
export const CARPET_HEAD_LEFT: SnakeArt = { ...CORN, period: PERIOD, drawStrip: stripOf(true) };
