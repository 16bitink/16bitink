import { type Draw } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { rgba } from '../../../src/art/wash';
import { hairs } from '../badger/badgerPaint';

/**
 * Paint for the meerkat (Suricata suricatta): sandy tan fur grizzled with
 * grey, lit warm on the rounds and sinking to a cool brown underneath; a
 * paler cream face and throat; the belly thinly furred, its darker skin
 * showing through; faint dark bands across the back; black eye patches,
 * black crescent ears, a black nose and a black tail tip. Dark claws.
 */
export const M = {
  fur: '#bf9c72', furLit: '#e9d0a4', furMid: '#9f825f', furDeep: '#5f4630', grizzle: '#7b7166', grey: '#b8ac98',
  band: '#5b4029', cream: '#efdfbf', creamDeep: '#cdb48c', belly: '#d2b68c', skin: '#7a5a44',
  patch: '#1d1510', patchLit: '#4a3a2e', ear: '#18110c', nose: '#17110d', tip: '#1a120c',
  claw: '#3b2c20', clawLit: '#7a6450', iris: '#3a2412', irisLit: '#6e4826', mouth: '#a0444c', mouthDeep: '#521a22', tooth: '#f6efdf',
  line: '#120c08',
} as const;

const bounds = (shape: readonly Pt[]): { x0: number; x1: number; y0: number; y1: number } => {
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

/**
 * Tan fur over a shape: the base wash, lit from above (`light` is the
 * direction the light comes from, radians), deep on the far side, a warm
 * glaze where the form's round (`lit`) catches the sun, and grizzled hairs
 * combed along `comb`. `dark` dims it for the far limbs.
 */
export function furWash(d: Draw, shape: readonly Pt[], lit: Pt, comb: (x: number, y: number) => number, seed: number, n: number, dark = false, len = 7): void {
  const { pen } = d;
  const { ctx } = pen;
  const b = bounds(shape);
  pen.fill(shape, dark ? M.furMid : M.fur, 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    g.addColorStop(0, rgba(M.furLit, dark ? 0.25 : 0.55));
    g.addColorStop(0.45, rgba(M.fur, 0));
    g.addColorStop(0.78, rgba(M.furDeep, dark ? 0.45 : 0.3));
    g.addColorStop(1, rgba(M.furDeep, dark ? 0.85 : 0.75));
    ctx.fillStyle = g;
    ctx.fillRect(b.x0 - 2, b.y0 - 2, b.x1 - b.x0 + 4, b.y1 - b.y0 + 4);
    glaze(ctx, lit.x, lit.y, Math.max(8, (b.x1 - b.x0) * 0.36), Math.max(6, (b.y1 - b.y0) * 0.26), 0, M.furLit, dark ? 0.2 : 0.5);
    if (dark) ctx.fillStyle = rgba(M.furDeep, 0.35);
    if (dark) ctx.fillRect(b.x0 - 2, b.y0 - 2, b.x1 - b.x0 + 4, b.y1 - b.y0 + 4);
  });
  hairs(d, shape, n, seed, len, comb, dark ? FAR_TONES : FUR_TONES, 0.4);
  grizzle(d, shape, Math.round(n * 0.6), seed + 9, len * 0.45, dark);
}

export const FUR_TONES: readonly (readonly [string, number])[] = [[M.furLit, 2.4], [M.fur, 2], [M.furMid, 2], [M.grizzle, 1.2], [M.furDeep, 1], [M.grey, 0.8]];
export const FAR_TONES: readonly (readonly [string, number])[] = [[M.furMid, 3], [M.furDeep, 2], [M.grizzle, 1.4]];
export const CREAM_TONES: readonly (readonly [string, number])[] = [[M.cream, 3], [M.creamDeep, 2], [M.furLit, 1.5]];
export const DARK_TONES: readonly (readonly [string, number])[] = [[M.patch, 3], [M.patchLit, 1.2], [M.tip, 2]];

/**
 * A smooth limb or trunk through its joints (Catmull-Rom), `widths` the full
 * width at each joint, with rounded ends: a closed outline. Its points run
 * down one side from the first joint, round the far end, back up the other
 * side and round the first end.
 */
export function roundLimb(joints: readonly Pt[], widths: readonly number[], capStart = true): Pt[] {
  const spine: Pt[] = [];
  const w: number[] = [];
  for (let i = 0; i + 1 < joints.length; i++) {
    const a = joints[Math.max(0, i - 1)]!;
    const b = joints[i]!;
    const c = joints[i + 1]!;
    const e = joints[Math.min(joints.length - 1, i + 2)]!;
    for (let k = 0; k < 8; k++) {
      const s = k / 8;
      const cr = (p0: number, p1: number, p2: number, p3: number): number =>
        0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s);
      spine.push({ x: cr(a.x, b.x, c.x, e.x), y: cr(a.y, b.y, c.y, e.y) });
      w.push(widths[i]! + (widths[i + 1]! - widths[i]!) * (s * s * (3 - 2 * s)));
    }
  }
  spine.push(joints[joints.length - 1]!);
  w.push(widths[widths.length - 1]!);
  const n = spine.length;
  const dirAt = (i: number): number => {
    const p = spine[Math.max(0, i - 1)]!;
    const q = spine[Math.min(n - 1, i + 1)]!;
    return Math.atan2(q.y - p.y, q.x - p.x);
  };
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = dirAt(i) + Math.PI / 2;
    const r = w[i]! / 2;
    left.push({ x: spine[i]!.x + Math.cos(a) * r, y: spine[i]!.y + Math.sin(a) * r });
    right.push({ x: spine[i]!.x - Math.cos(a) * r, y: spine[i]!.y - Math.sin(a) * r });
  }
  const cap = (i: number, from: number): Pt[] => {
    const r = w[i]! / 2;
    return Array.from({ length: 7 }, (_, k) => {
      const a = from - (Math.PI * (k + 1)) / 8;
      return { x: spine[i]!.x + Math.cos(a) * r, y: spine[i]!.y + Math.sin(a) * r };
    });
  };
  const endCap = cap(n - 1, dirAt(n - 1) + Math.PI / 2);
  const startCap = capStart ? cap(0, dirAt(0) - Math.PI / 2) : [];
  return [...left, ...endCap, ...[...right].reverse(), ...startCap];
}

/** Grizzled fur: short broken ticks, grey-tipped and dark-banded, scattered over a shape so it never reads as a smooth fill. */
export function grizzle(d: Draw, shape: readonly Pt[], n: number, seed: number, len: number, dark = false): void {
  const { pen } = d;
  const b = bounds(shape);
  let s = seed;
  const rnd = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const tones = dark ? [M.furDeep, M.grizzle, M.band] : [M.grey, M.grizzle, M.furLit, M.band, '#f3e6cc'];
  pen.clipped(shape, () => {
    for (let i = 0; i < n; i++) {
      const x = b.x0 + rnd() * (b.x1 - b.x0);
      const y = b.y0 + rnd() * (b.y1 - b.y0);
      const a = Math.PI + (rnd() - 0.5) * 1.1;
      const l = len * (0.5 + rnd());
      pen.hair([{ x, y }, { x: x + Math.cos(a) * l, y: y + Math.sin(a) * l }], 0.35 + rnd() * 0.3, tones[Math.floor(rnd() * tones.length)]!, 0.55);
    }
  });
}

/** Warm rim light from the low sun (upper right): a glow just inside the edge, strongest on the sunward side. */
export function rimLight(d: Draw, shape: readonly Pt[], alpha: number): void {
  const { pen } = d;
  const { ctx } = pen;
  const b = bounds(shape);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(b.x0, b.y1, b.x1, b.y0);
    g.addColorStop(0, rgba('#ffd9a0', 0));
    g.addColorStop(0.55, rgba('#ffd9a0', alpha * 0.25));
    g.addColorStop(1, rgba('#ffe2b0', alpha));
    ctx.save();
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(2.5, Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.12);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  });
}
