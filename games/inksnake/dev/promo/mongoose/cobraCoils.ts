import { type Draw, pt, ribbon } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { C, LIGHT, ramp } from './cobraTone';
import { inside } from './paint';

/**
 * The cobra's coils: one body wound in a spiral, about two and a half turns,
 * from its hidden end in the middle of the pile (where the neck rises) out
 * and down to a lower turn on the ground and a tail that tapers off round
 * the front. Each stretch is a glossy round tube: shaded across its round
 * from the light (upper left), a shine along its lit side, a bounce of light
 * on its shadow side, and overlapping scales that follow the body. The upper
 * turn casts a shadow on the lower; the lower presses a dark crease into
 * the ground. Drawn back half first, then the front, so turns overlap as
 * they lie.
 */

const TURNS = 2.475;
const A_TOP = Math.PI * 1.5;
const N = 300;
/** Where the spiral drops from its upper turn to its lower, and where the tail starts to taper. */
const DROP = [0.36, 0.52] as const;
const TAIL = 0.9;

const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

interface Sample {
  readonly p: Pt;
  readonly w: number;
  readonly a: number;
  readonly s: number;
}

function sampleAt(s: number): Sample {
  const a = A_TOP - s * TURNS * Math.PI * 2;
  const low = smooth((s - DROP[0]) / (DROP[1] - DROP[0]));
  const out = smooth((s - 0.8) / 0.2);
  const cx = 16 - 16 * low;
  const cy = -80 + 44 * low;
  const rx = 132 + 50 * low + 46 * out;
  const ry = 38 + 12 * low + 24 * out;
  const taper = s < TAIL ? 1 : Math.max(0.08, (1 - (s - TAIL) / (1 - TAIL)) ** 1.15);
  return { p: pt(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry), w: (55 + 6 * low) * taper, a, s };
}

const SAMPLES: readonly Sample[] = Array.from({ length: N + 1 }, (_, i) => sampleAt(i / N));

interface Piece {
  readonly run: readonly Sample[];
  readonly front: boolean;
  /** Draw order within its half: lower turns first, the tail last. */
  readonly order: number;
}

/** The spiral cut where it passes the far left and right (where front turns to back), and where the tail starts. */
function pieces(): Piece[] {
  const out: Piece[] = [];
  let start = 0;
  const isFront = (q: Sample): boolean => Math.sin(q.a) > 0;
  const level = (q: Sample): number => (q.s >= TAIL ? 3 : q.s < DROP[0] + 0.06 ? 2 : 1);
  for (let i = 1; i <= N; i++) {
    const cut = i === N || isFront(SAMPLES[i]!) !== isFront(SAMPLES[start + 1]!) || level(SAMPLES[i]!) !== level(SAMPLES[start + 1]!);
    if (!cut) continue;
    const run = SAMPLES.slice(start, Math.min(N, i + 1) + 1);
    const mid = SAMPLES[Math.floor((start + i) / 2)]!;
    const front = isFront(mid);
    out.push({ run, front, order: front ? level(mid) : -mid.s });
    start = i;
  }
  return out;
}

const PIECES = pieces();
const BODY = ramp(C.body, 26);

/** A tube along `spine` with full widths `w`, shifted `k` of its half width towards the light. */
function band(spine: readonly Pt[], w: readonly number[], k: number, width: number): Pt[] {
  const moved = spine.map((q, i) => pt(q.x + LIGHT.x * k * w[i]! * 0.5, q.y + LIGHT.y * k * w[i]! * 0.5));
  return ribbon(moved, (u) => w[Math.round(u * (w.length - 1))]! * width).shape;
}

/** Overlapping scales: little arcs across the body, each scale's free edge towards the tail, the lit side's scales catching light. */
function scales(ctx: CanvasRenderingContext2D, run: readonly Sample[], seed: number): void {
  const rng = createRng(seed);
  const dark = new Path2D();
  const lit = new Path2D();
  for (let i = 1; i < run.length - 1; i += 2) {
    const q = run[i]!;
    const b = run[i + 1]!;
    const f = run[i - 1]!;
    const len = Math.hypot(b.p.x - f.p.x, b.p.y - f.p.y) || 1;
    const t = pt((b.p.x - f.p.x) / len, (b.p.y - f.p.y) / len);
    const n = pt(-t.y, t.x);
    const size = Math.max(3, q.w / 6.5);
    const row = (i / 2) % 2 ? 0.5 : 0;
    for (let v = -0.86 + row * (2 / 6.5); v < 0.9; v += 2 / 6.5) {
      if (rng() < 0.12) continue;
      const squash = Math.sqrt(1 - v * v);
      const c = pt(q.p.x + n.x * v * q.w * 0.5, q.p.y + n.y * v * q.w * 0.5);
      const half = size * 0.5 * squash;
      const bow = size * 0.42;
      const path = (n.x * v * LIGHT.x + n.y * v * LIGHT.y) > 0.15 ? lit : dark;
      path.moveTo(c.x - n.x * half, c.y - n.y * half);
      path.quadraticCurveTo(c.x + t.x * bow, c.y + t.y * bow, c.x + n.x * half, c.y + n.y * half);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(30, 18, 6, 0.32)';
  ctx.stroke(dark);
  ctx.strokeStyle = 'rgba(255, 238, 196, 0.42)';
  ctx.stroke(lit);
  ctx.restore();
}

/** One stretch of body: inked edges, the round painted in bands from shadow to light, the shine, the bounce, the scales. */
export function paintTube(d: Draw, run: readonly Sample[] | readonly { p: Pt; w: number }[], seed: number): Pt[] {
  const { ctx } = d.pen;
  const spine = run.map((q) => q.p);
  const w = run.map((q) => q.w);
  const rib = ribbon(spine, (u) => w[Math.round(u * (w.length - 1))]!);
  // The two long edges inked at an even width (no tapered ends, so pieces meet without a notch).
  ctx.save();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 4.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  // The edge towards the coil's middle (the hole's rim) fades out at a piece's ends, where it folds out of sight, so it ends in a soft point, not a notch.
  const centre = pt(spine.reduce((a, q) => a + q.x, 0) / spine.length, spine.reduce((a, q) => a + q.y, 0) / spine.length);
  const dist = (e: readonly Pt[]): number => e.reduce((a, q) => a + Math.hypot(q.x - centre.x, q.y - centre.y), 0);
  const inner = dist(rib.top) < dist(rib.bot) ? rib.top : rib.bot;
  for (const edge of [rib.top, rib.bot]) {
    if (edge !== inner || edge.length < 24) {
      ctx.beginPath();
      edge.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
      ctx.stroke();
      continue;
    }
    for (let i = 1; i < edge.length; i++) {
      const fade = Math.min(1, Math.min(i, edge.length - 1 - i) / 12);
      ctx.lineWidth = 4.4 * (0.15 + 0.85 * fade);
      ctx.globalAlpha = 0.25 + 0.75 * fade;
      ctx.beginPath();
      ctx.moveTo(edge[i - 1]!.x, edge[i - 1]!.y);
      ctx.lineTo(edge[i]!.x, edge[i]!.y);
      ctx.stroke();
    }
  }
  ctx.restore();
  inside(ctx, [rib.shape], () => {
    d.pen.fill(rib.shape, C.body[0], 1);
    BODY.forEach((colour, i) => {
      const k = i / (BODY.length - 1);
      d.pen.fill(band(spine, w, 0.5 * k, 1 - 0.78 * k), colour, 1);
    });
    d.pen.fill(band(spine, w, -0.78, 0.16), C.bounce, 0.55);
    d.pen.fill(band(spine, w, 0.6, 0.12), C.shine, 0.5);
    d.pen.fill(band(spine, w, 0.62, 0.05), '#ffffff', 0.45);
    scales(ctx, run as readonly Sample[], seed);
  });
  return rib.shape;
}

/** The dark crease where a turn presses on the ground, and the shadow it casts on a turn below. */
function contact(ctx: CanvasRenderingContext2D, run: readonly Sample[], on?: readonly (readonly Pt[])[]): void {
  const draw = (): void => {
    for (let i = 0; i < run.length; i += 3) {
      const q = run[i]!;
      glaze(ctx, q.p.x + 4, q.p.y + q.w * 0.5 + (on ? 4 : 1), q.w * 0.7, q.w * (on ? 0.3 : 0.16), 0, '#1a0e03', on ? 0.2 : 0.3);
    }
  };
  if (on) inside(ctx, on, draw);
  else draw();
}

/** The coils' back half (behind the neck). */
export function drawBackCoils(d: Draw): void {
  for (const piece of PIECES.filter((p) => !p.front).sort((a, b) => a.order - b.order)) {
    if (piece.run[0]!.s > DROP[1]) contact(d.pen.ctx, piece.run);
    paintTube(d, piece.run, 300 + Math.round(piece.run[0]!.s * 1000));
  }
}

/** The coils' front half (over the neck's root): the lower turn, the upper turn lying on it, the tail in front. */
export function drawFrontCoils(d: Draw): void {
  const lower: Pt[][] = [];
  for (const piece of PIECES.filter((p) => p.front).sort((a, b) => a.order - b.order)) {
    const onGround = piece.order !== 2;
    if (onGround) contact(d.pen.ctx, piece.run);
    else contact(d.pen.ctx, piece.run, lower);
    const shape = paintTube(d, piece.run, 300 + Math.round(piece.run[0]!.s * 1000));
    if (onGround) lower.push(shape);
  }
}

/** Where the neck rises out of the pile (hidden behind the upper turn's front). */
export const NECK_ROOT = pt(24, -54);
