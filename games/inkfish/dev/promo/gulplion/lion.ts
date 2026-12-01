import { INK, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { type Brush, blit, bucketFor, columnWash, contour, dab, frames, lazily, px, softLine } from '../seal/art/paint';
import { drawPectoral, drawPelvics, drawSoftFins, drawSpines, drawTail, drawTentacles, type FinPose } from './lionFins';
import { BANDS, BODY, BODY_BOX, bellyAt, CHIN, EYE, EYE_R, GILL, LEN, MOUTH, topAt } from './lionShape';

/**
 * The painted red lionfish: the body baked per line-boil frame (cream washed
 * round with broad red-brown bands that pale towards the belly, a darker back,
 * a cool shade under it, a sheen along the flank, the gill cover, the shut
 * mouth), then the fins (lionFins.ts) and the eye live.
 */

/** One band: a strip leaning back at the top, wavy, narrow at the top and bottom edges. */
function bandShape(b: (typeof BANDS)[number]): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const v = i / 14;
    const x0 = b.x + b.lean * (0.5 - v) * 2 + 2.5 * Math.sin(v * 9 + b.x);
    const y = topAt(x0) - 8 + (bellyAt(x0) - topAt(x0) + 16) * v;
    const w = (b.w / 2) * (0.75 + 0.35 * Math.sin(Math.PI * v));
    left.push({ x: x0 - w, y });
    right.push({ x: x0 + w, y });
  }
  return [...left, ...right.reverse()];
}

function paintBody(k: Brush): void {
  const { ctx, pen } = k;
  pen.clipped(BODY, () => {
    columnWash(ctx, -136, 204, 2, topAt, bellyAt, () => [[0, '#d9c2a6'], [0.45, '#f5e8d4'], [1, '#f1e6d8']], 40);
    // The broad bands, deep at the back, redder down the flank, fading out on the pale belly.
    for (const b of BANDS) {
      const shape = bandShape(b);
      const g = ctx.createLinearGradient(0, topAt(b.x) - 6, 0, bellyAt(b.x) + 6);
      g.addColorStop(0, '#5a150c');
      g.addColorStop(0.3, '#8e2a1a');
      g.addColorStop(0.62, '#b4472f');
      g.addColorStop(0.86, 'rgba(196,112,86,0.5)');
      g.addColorStop(1, 'rgba(210,150,120,0.15)');
      ctx.fillStyle = g;
      ctx.beginPath();
      shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    }
    // A thin red line down each cream gap.
    for (let i = 0; i < BANDS.length - 1; i++) {
      const a = BANDS[i]!;
      const b = BANDS[i + 1]!;
      const x = (a.x - a.w / 2 + b.x + b.w / 2) / 2;
      const lean = (a.lean + b.lean) / 2;
      const line = Array.from({ length: 9 }, (_, j) => {
        const v = j / 8;
        const xx = x + lean * (0.5 - v) * 2;
        return { x: xx, y: topAt(xx) + (bellyAt(xx) - topAt(xx)) * v };
      });
      pen.hair(line.slice(0, 7), px(k, 1.6), '#a3402c', 0.55);
    }
    // The head's narrow stripes running down from the brow and back from the eye.
    for (const [x0, y0, x1, y1] of [[160, -40, 150, 40], [176, -18, 168, 28], [134, -56, 124, 50], [170, -30, 192, -4]] as const) {
      pen.hair([{ x: x0, y: y0 }, { x: (x0 + x1) / 2 - 3, y: (y0 + y1) / 2 }, { x: x1, y: y1 }], px(k, 3.2), '#8c2717', 0.75);
    }
    // Shade: the dark back, a cool shade under the belly in the deep water's light.
    columnWash(ctx, -136, 204, 3, topAt, bellyAt, () => [[0, 'rgba(40,6,4,0.42)'], [0.32, 'rgba(40,6,4,0)'], [0.7, 'rgba(24,34,80,0)'], [1, 'rgba(24,34,80,0.3)']], 40);
    softLine(ctx, contour(topAt, bellyAt, 0.33, 150, -110, 6), 18, '#fff6e8', 0.12, 6);
    dab(ctx, 150, 6, 26, '255,240,222', 0.2);
    dab(ctx, 60, -10, 50, '255,236,214', 0.1);
    // The gill cover: its shadow on the body behind it, a lit rim.
    softLine(ctx, GILL.map((p) => ({ x: p.x - 7, y: p.y })), 14, '#2a0904', 0.22, 5);
    softLine(ctx, GILL.map((p) => ({ x: p.x + 3, y: p.y })), 4, '#fff1dc', 0.2, 3);
    // Fine scale ticks and a few dark freckles on the head.
    for (let i = 0; i < 90; i++) {
      const x = -110 + pen.rng() * 200;
      const v = 0.1 + pen.rng() * 0.8;
      const y = topAt(x) + (bellyAt(x) - topAt(x)) * v;
      pen.hair([{ x: x + 1.5, y: y - 2.5 }, { x: x - 1.5, y }, { x: x + 1.5, y: y + 2.5 }], px(k, 0.7), '#4a140b', 0.22);
    }
    for (let i = 0; i < 16; i++) pen.dot(120 + pen.rng() * 70, -30 + pen.rng() * 60, 1.4, '#3a0e08', 0.45);
  });
  pen.stroke(GILL, px(k, 1.3), INK, 0.65, false);
  // The shut mouth: a pale lip over a firm line, the jaw's line under it.
  pen.hair(MOUTH.map((p) => ({ x: p.x, y: p.y - 2 })), px(k, 2.4), '#f6dcc6', 0.7);
  pen.stroke(MOUTH, px(k, 1.8), INK, 1, false);
  pen.hair(CHIN, px(k, 1.1), INK, 0.45);
  pen.stroke([...BODY, BODY[0]!], px(k, 2.4), INK, 1, true);
}

const bodies = lazily((b) => frames(BODY_BOX, b, 71023, paintBody));

/** The eye: a dark socket, a golden-red iris crossed by the head's dark bar, a round pupil and a bright catchlight. */
function drawEye(ctx: CanvasRenderingContext2D, wide: number, lw: number): void {
  const r = EYE_R * (1 + 0.14 * wide);
  const { x, y } = EYE;
  ctx.save();
  const socket = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5);
  socket.addColorStop(0, 'rgba(40,8,4,0.6)');
  socket.addColorStop(1, 'rgba(40,8,4,0)');
  ctx.fillStyle = socket;
  ctx.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const iris = ctx.createRadialGradient(x + 2, y + 3, r * 0.1, x, y, r);
  iris.addColorStop(0, '#f2c45a');
  iris.addColorStop(0.5, '#c46a26');
  iris.addColorStop(1, '#4e1408');
  ctx.fillStyle = iris;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(70,14,6,0.45)';
  ctx.fillRect(x - r * 0.28, y - r, r * 0.5, 2 * r);
  ctx.fillStyle = '#0a0503';
  ctx.beginPath();
  ctx.arc(x + 1.5, y + 1, r * (0.46 - 0.12 * wide), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.35, y - r * 0.4, r * 0.24, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y + r * 0.45, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8 * lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (wide > 0.01) {
    // The brow lifts in alarm.
    ctx.globalAlpha = Math.min(1, wide * 2);
    ctx.lineWidth = 2.4 * lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 1.45, -Math.PI * 0.78, -Math.PI * 0.25);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** Where and how the lionfish is drawn: screen centre, length in screen px, facing, nose-up tilt, squash and stretch. */
export interface LionPose {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly facing: 1 | -1;
  readonly tilt: number;
  readonly squash: number;
  readonly stretch: number;
}

export interface LionLook extends FinPose {
  /** Eyes wide in alarm, 0 .. 1. */
  readonly wide: number;
}

function enter(ctx: CanvasRenderingContext2D, p: LionPose): number {
  const u = p.length / LEN;
  ctx.translate(p.x, p.y);
  ctx.scale(p.facing, 1);
  ctx.rotate(-p.tilt);
  ctx.scale(u * p.stretch, u * p.squash);
  return u * Math.max(p.stretch, p.squash);
}

/** A point of the lionfish (local units) on screen. */
export function lionPoint(p: LionPose, q: Pt): Pt {
  const u = p.length / LEN;
  const lx = q.x * u * p.stretch;
  const ly = q.y * u * p.squash;
  const c = Math.cos(-p.tilt);
  const s = Math.sin(-p.tilt);
  return { x: p.x + p.facing * (lx * c - ly * s), y: p.y + lx * s + ly * c };
}

/** Bakes the size the short opens at. */
export function prepareLion(pxPerUnit: number): void {
  bodies(bucketFor(pxPerUnit));
}

export function drawLion(ctx: CanvasRenderingContext2D, p: LionPose, look: LionLook, boil: number): void {
  ctx.save();
  const scale = enter(ctx, p);
  const lw = 1 / scale;
  const bucket = bucketFor(scale);
  const f = ((boil % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;
  ctx.lineJoin = 'round';
  drawPectoral(ctx, look, true, lw, f);
  drawPelvics(ctx, look, lw);
  drawSoftFins(ctx, look, lw);
  drawTail(ctx, look, lw);
  drawSpines(ctx, look, lw, f);
  blit(ctx, bodies(bucket)[f]!, BODY_BOX, bucket.res);
  drawPectoral(ctx, look, false, lw, f);
  drawEye(ctx, look.wide, lw);
  drawTentacles(ctx, lw, f);
  ctx.restore();
}
