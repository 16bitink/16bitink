import { lerp, ramp } from '../short';
import type { Pt } from '../sprites';
import { bakeFeather, bakeScale, type Feather } from './featherArt';
import type { Rig } from './rig';
import { drawColumns } from './slices';
import { fanOpen, rimAt, RUMP, shiver, SNAP_AT, SNEEZE_AT, SOUVENIR, tickleAt } from './story';

/** The peacock's train: where every feather points at a moment, from folded behind him to the whole fan, and the one left out at the end. */
interface Row { readonly length: number; readonly scale: number; readonly count: number }
const ROWS: readonly Row[] = [
  { length: 575, scale: 0.98, count: 25 }, { length: 515, scale: 0.94, count: 24 }, { length: 448, scale: 0.88, count: 21 }, { length: 378, scale: 0.8, count: 19 },
  { length: 308, scale: 0.7, count: 17 }, { length: 240, scale: 0.6, count: 15 }, { length: 180, scale: 0.5, count: 13 },
];
const SCALES = [{ length: 130, count: 15 }, { length: 98, count: 13 }, { length: 66, count: 10 }] as const;

export interface TrainCast { readonly rows: readonly (readonly [Feather, Feather])[]; readonly scale: Feather; readonly souvenir: Feather }
export function bakeTrain(): TrainCast {
  return {
    rows: ROWS.map((r, i) => [bakeFeather(r.length, r.scale, 900 + i * 10), bakeFeather(r.length, r.scale, 905 + i * 10)] as const),
    scale: bakeScale(990),
    souvenir: bakeFeather(575, 1.05, 995),
  };
}

const RAD = Math.PI / 180;
/** Folded, frame 1's sweep, the fan: the middle feather's way (0 right, 90 up, 180 left), half the spread, and the bend along a feather. */
const SHAPES = [{ mid: 180, spread: 7.5, bend: 3 }, { mid: 172, spread: 33, bend: 26 }, { mid: 95, spread: 122, bend: 4 }] as const;
const HALF = 0.3;

/** Feather `u` (-1 .. 1 across the train) at openness `o`: its angle and bend, radians. */
export function featherAt(u: number, o: number): { readonly angle: number; readonly bend: number } {
  const [a, b, k] = o < HALF ? [SHAPES[0], SHAPES[1], o / HALF] as const : [SHAPES[1], SHAPES[2], (o - HALF) / (1 - HALF)] as const;
  const [mid, spread, bend] = [lerp(a.mid, b.mid, k), lerp(a.spread, b.spread, k), lerp(a.bend, b.bend, k)];
  return { angle: (mid - u * spread) * RAD, bend: (bend - u * bend * 0.4) * RAD };
}

/** Points along a feather from its root: it leaves at `angle` and bends on by `bend` over its length. */
function curveOf(root: Pt, angle: number, bend: number, length: number, n: number): readonly { readonly p: Pt; readonly angle: number }[] {
  let p = root;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = angle + bend * (i / n) ** 1.3;
    if (i > 0) p = { x: p.x + (Math.cos(a) * length) / n, y: p.y - (Math.sin(a) * length) / n };
    return { p, angle: a };
  });
}

function drawFeather(ctx: CanvasRenderingContext2D, f: Feather, root: Pt, angle: number, bend: number, size: number, from = 0): void {
  const n = Math.abs(bend) > 0.5 ? 40 : 12;
  const length = (f.length - from) * size;
  const half = (f.width / 2) * size;
  const cols = curveOf(root, angle, bend, length, n).map(({ p, angle: a }, i) => {
    const side = { x: Math.sin(a) * half, y: Math.cos(a) * half };
    return { u: from + ((f.length - from) * i) / n, top: { x: p.x - side.x, y: p.y - side.y }, bottom: { x: p.x + side.x, y: p.y + side.y } };
  });
  drawColumns(ctx, { canvas: f.canvas, res: f.res, v0: 0, v1: f.width }, cols, 0.6);
}

/** The dark web of the train under its feathers, so the ground doesn't glint through. */
function drawWeb(ctx: CanvasRenderingContext2D, root: Pt, openOf: (u: number) => number, size: number): void {
  const reach = 480 * size;
  const edge = Array.from({ length: 41 }, (_, i) => {
    const { angle, bend } = featherAt((i / 20 - 1) * 0.92, openOf(i / 20 - 1));
    return curveOf(root, angle, bend * 0.85, reach, 8);
  });
  const pts = [...edge[0]!.map((c) => c.p), ...edge.map((c) => c[8]!.p), ...[...edge[40]!].reverse().map((c) => c.p)];
  const g = ctx.createRadialGradient(root.x, root.y, 40, root.x, root.y, reach);
  g.addColorStop(0, '#0f3a34');
  g.addColorStop(0.6, '#1d5340');
  g.addColorStop(1, 'rgba(38,92,62,0.75)');
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Where the train is rooted, along the bird and off its axis. */
export const ROOT = { a: RUMP - 12, h: 34 } as const;

/** A feather's reach when folded: uneven, so no two eyes lie side by side. */
const foldedLength = (r: number, i: number): number => ROWS[r]!.length * (1 - 0.13 * ((i * 0.618 + r * 0.37) % 1));

/** The train at t, rooted at `root` (world px). */
export function drawTrain(ctx: CanvasRenderingContext2D, cast: TrainCast, t: number, root: Pt): void {
  const shake = shiver(t);
  const size = 1 + 0.12 * ramp(fanOpen(t), 0.3, 1);
  // The outer feathers lag the middle ones a touch.
  const openOf = (u: number): number => fanOpen(t - 0.05 * Math.abs(u) * (t > 1 && t < 5 ? 1 : 0));
  drawWeb(ctx, root, openOf, size);
  // Folded, a few feathers lie over the rest, shorter over longer, so their eyes run down the whole train.
  const folded = fanOpen(t) < 0.2;
  const order = ROWS.flatMap((row, r) => Array.from({ length: row.count }, (_, i) => ({ row, r, i, shown: folded && (i * 5 + r * 3) % 7 === 0 })));
  const sorted = folded ? [...order.filter((f) => !f.shown), ...order.filter((f) => f.shown).sort((a, b) => foldedLength(b.r, b.i) - foldedLength(a.r, a.i))] : order;
  for (const { row, r, i } of sorted) {
    const u = (2 * i + 1) / row.count - 1 + (r % 2 ? 0.4 : 0) / row.count;
    const { angle, bend } = featherAt(u, openOf(u));
    const quiver = shake * 0.014 * Math.sin(2 * Math.PI * 8 * t + i * 2.1 + r);
    const sway = 0.012 * Math.sin((2 * Math.PI * 2 * t) / 3 + u * 3);
    const uneven = lerp(foldedLength(r, i) / row.length, 1 + 0.03 * Math.sin(i * 5.3 + r * 2), ramp(fanOpen(t), 0, 0.3));
    drawFeather(ctx, cast.rows[r]![i % 2]!, root, angle + quiver + sway, bend, size * uneven);
  }
  if (rimAt(t) < 560) SCALES.forEach(({ length, count }) => {
    for (let i = 0; i < count; i++) {
      const u = (2 * i + 1) / count - 1;
      const { angle, bend } = featherAt(u, openOf(u));
      const from = length - 60;
      const at = curveOf(root, angle, bend * 0.2, from * size, 2)[2]!;
      drawFeather(ctx, cast.scale, at.p, at.angle, 0, size);
    }
  });
}

/** Whether the souvenir is drawn on its own: from the last of the slurp to the sneeze. */
export const souvenirOut = (t: number): boolean => rimAt(t) > RUMP + 60 && t < SNEEZE_AT + 0.4;

/** The one feather that never went in: its root end in the lips, its eye out; it wags, then curls up onto the snout. */
export function drawSouvenir(ctx: CanvasRenderingContext2D, cast: TrainCast, t: number, rig: Rig): void {
  const f = cast.souvenir;
  const rim = rimAt(t);
  const out = Math.min(f.length, SOUVENIR + Math.max(0, 880 - rim));
  const from = f.length - out - 24;
  const curl = tickleAt(t) * (t < SNEEZE_AT ? 1 : 1 - ramp(t, SNEEZE_AT, SNEEZE_AT + 0.08));
  const flick = ramp(t, SNAP_AT - 0.05, SNAP_AT + 0.1);
  const wag = flick * (0.16 * Math.sin(2 * Math.PI * 1.33 * t) + 0.5 * Math.exp(-4 * Math.max(0, t - SNAP_AT)) * Math.sin(18 * (t - SNAP_AT)));
  const tickle = curl * 0.12 * Math.sin(2 * Math.PI * 6 * t);
  const root = { x: rig.snout.x - rig.forward.x * 24, y: rig.snout.y - rig.forward.y * 24 + 6 };
  const forward = Math.PI + Math.atan2(rig.forward.y, -rig.forward.x);
  drawFeather(ctx, f, root, forward + lerp(0.05, 0.35, curl) * flick, -(0.25 * flick + wag) - curl * 3.0 + tickle, 1, Math.max(0, from));
}
