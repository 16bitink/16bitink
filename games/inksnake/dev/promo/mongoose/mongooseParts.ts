import { capsule, closed, type Draw, oval, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { grizzle, mottle, tufts } from './coat';
import { glazeIn, place, through, underline, wash } from './paint';

/**
 * The mongoose's legs and tail. Legs: short and strong, darker than the
 * body, two bones solved from the hip or shoulder to each paw so a paw on
 * the ground stays put (the hind knee forward and its heel lifted, the
 * fore elbow back); five toes on every foot (four in a row on the ground,
 * the short first toe set higher at the back), each with a curved claw. The
 * tail: as long as the body, thick and bushy, tapering to a paler tip, its
 * edge broken into soft tufts.
 */

export const LEG_INK = { line: '#211b16', claw: '#2f261d', clawLit: '#cdbf9f', pad: '#1c1713' } as const;

/** The middle joint of a two-bone limb from `a` towards `b` (`bend` picks the side it folds to), and where its end lands. */
export function solve(a: Pt, b: Pt, l1: number, l2: number, bend: 1 | -1): { joint: Pt; end: Pt } {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const reach = Math.min(d, l1 + l2 - 0.5);
  const base = Math.atan2(b.y - a.y, b.x - a.x);
  const cos = (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach);
  const ang = base + bend * Math.acos(Math.max(-1, Math.min(1, cos)));
  return { joint: pt(a.x + Math.cos(ang) * l1, a.y + Math.sin(ang) * l1), end: pt(a.x + Math.cos(base) * reach, a.y + Math.sin(base) * reach) };
}

export interface Leg {
  /** The thigh or upper arm: painted with the body (one coat, no seam). */
  readonly upper: Pt[];
  readonly pieces: readonly Pt[][];
  readonly toes: readonly Pt[][];
  readonly claws: readonly Pt[][];
}

/** Four toes along the paw's front on the ground, the short first toe higher at its back; a curved claw on each. */
function paw(heel: Pt, toe: Pt, size: number): { toes: Pt[][]; claws: Pt[][] } {
  const a = Math.atan2(toe.y - heel.y, toe.x - heel.x);
  const toes: Pt[][] = [];
  const claws: Pt[][] = [];
  for (let i = 0; i < 5; i++) {
    const first = i === 4;
    const c = first ? place(heel, a, pt(size * 0.7, -size * 0.25)) : place(toe, a, pt(-i * size * 0.42, size * 0.05 + (i % 2) * size * 0.04));
    const r = first ? size * 0.26 : size * 0.36;
    toes.push(oval(c.x, c.y, r, r * 0.82, 10));
    const from = place(c, a, pt(r * 0.6, -r * 0.2));
    claws.push(through([from, place(c, a, pt(r * 1.4, 0)), place(c, a, pt(r * 1.9, r * 0.75))], 4));
  }
  return { toes, claws };
}

export function hindLeg(hip: Pt, toe: Pt): Leg {
  const hock = pt(toe.x - 34, toe.y - 13);
  const { joint: knee, end } = solve(hip, hock, 62, 54, -1);
  const foot = pt(end.x + 34, end.y + 13);
  return { upper: capsule(hip, knee, 60, 34), pieces: [capsule(knee, end, 32, 19), capsule(end, foot, 20, 15)], ...paw(end, foot, 12) };
}

export function foreLeg(shoulder: Pt, toe: Pt): Leg {
  const wrist = pt(toe.x - 15, toe.y - 12);
  const { joint: elbow, end } = solve(shoulder, wrist, 48, 46, 1);
  const foot = pt(end.x + 15, end.y + 12);
  return { upper: capsule(shoulder, elbow, 46, 30), pieces: [capsule(elbow, end, 28, 18), capsule(end, foot, 18, 14)], ...paw(end, foot, 11) };
}

export function drawLeg(d: Draw, leg: Leg, far: boolean, seed: number): void {
  const shapes = far ? [leg.upper, ...leg.pieces, ...leg.toes] : [...leg.pieces, ...leg.toes];
  underline(d, shapes, 1.4, LEG_INK.line);
  wash(d, shapes, far ? [[0, '#3e352c'], [0.6, '#2c251f'], [1, '#1d1915']] : [[0, '#6a5d4c'], [0.4, '#4a3f33'], [1, '#26201b']]);
  mottle(d, shapes, 10, seed, 16, ['#5b4a38', '#2a231c', '#6e6250'], 0.3);
  grizzle(d, shapes, seed + 3, () => Math.PI / 2 + 0.2, far ? 160 : 240, 0.7);
  if (!far) glazeIn(d, leg.pieces, leg.pieces[0]![0]!, 16, 26, 0.3, '#f3ead6', 0.14);
  for (const t of leg.toes) d.pen.hair(closed(t).slice(4, 10), 0.8, LEG_INK.line, 0.7);
  for (const c of leg.claws) {
    d.pen.hair(c, 1.7, LEG_INK.claw, 0.95);
    d.pen.hair(c.slice(2), 0.7, LEG_INK.clawLit, 0.8);
  }
}

// ---------------------------------------------------------------- the tail

export interface TailPose {
  /** 0 straight back .. 1 arched high; how bushy (1 sleek .. 1.5 fluffed). */
  readonly tail: number;
  readonly fluff: number;
}

function tailSpine(p: TailPose, root: Pt): Pt[] {
  const keys: Pt[] = [root];
  let a = Math.PI + 0.2 + 0.7 * p.tail;
  let at = root;
  for (let i = 0; i < 7; i++) {
    a += 0.04 + 0.2 * p.tail;
    at = pt(at.x + Math.cos(a) * 36, at.y + Math.sin(a) * 36);
    keys.push(at);
  }
  return through(keys, 5);
}

/** The bushy tail: lobes of fur along the spine (a soft, uneven edge), thick near the root, tapering to a pale tip. */
export function drawTail(d: Draw, p: TailPose, root: Pt, seed: number): void {
  const s = tailSpine(p, root);
  const half = (u: number): number => (16 + 20 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.15)) ** 0.8) * p.fluff * (u > 0.82 ? Math.max(0.2, 1 - (u - 0.82) * 4.4) : 1);
  const lobes = s.filter((_, i) => i % 2 === 0).map((q, i, all) => {
    const u = (i * 2) / (s.length - 1);
    const r = half(u) * (1 + 0.07 * Math.sin(i * 2.3));
    return oval(q.x, q.y, r * 1.08, r, 14).map((v) => pt(v.x, v.y));
  });
  const tip = s[s.length - 1]!;
  const before = s[s.length - 4]!;
  const dir = Math.atan2(tip.y - before.y, tip.x - before.x);
  const point = [place(tip, dir, pt(-10, -8 * p.fluff)), place(tip, dir, pt(14, 0)), place(tip, dir, pt(-10, 8 * p.fluff))];
  const shapes = [...lobes, point];
  const dirAt = (x: number, y: number): number => {
    let best = 0;
    let bd = Infinity;
    s.forEach((q, i) => {
      const dd = (q.x - x) ** 2 + (q.y - y) ** 2;
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    const a = s[Math.max(0, best - 1)]!;
    const b = s[Math.min(s.length - 1, best + 1)]!;
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  underline(d, shapes, 1.5, LEG_INK.line);
  wash(d, shapes, [[0, '#8f8574'], [0.5, '#716857'], [1, '#4c443a']]);
  mottle(d, shapes, 26, seed, 26, ['#5c5345', '#a29680', '#8a7356', '#3e372f'], 0.22);
  // The last third pales to a buff tip.
  glazeIn(d, shapes, s[Math.round(s.length * 0.9)]!, 50 * p.fluff, 38 * p.fluff, dir, '#d9c69c', 0.85);
  glazeIn(d, shapes, tip, 30, 22, dir, '#f1e4c4', 0.95);
  grizzle(d, shapes, seed + 5, dirAt, Math.round(1100 * p.fluff), 1.2);
  // Lit along the top of the arch, shaded underneath.
  glazeIn(d, shapes, s[Math.round(s.length * 0.35)]!, 50, 18, dirAt(s[8]!.x, s[8]!.y), '#f3ead6', 0.16);
  const outline = lobes.flatMap((l) => l);
  tufts(d, outline, 3, seed + 7, 10 * p.fluff, (q) => dirAt(q.x, q.y), ['#8a806f', '#5a5246', '#b3a892'], 1.3);
}
