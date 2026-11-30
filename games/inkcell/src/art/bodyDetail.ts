import { radiusAt } from '../design/geometry';
import type { BodyShape } from '../design/types';
import type { Rng } from '../sim/rng';
import { CYTO, NUCLEUS, SHINE, type Wash } from './palette';
import { ellipse, INK, type Pen, type Pt } from './pen';

/**
 * The cell's insides, Haeckel style: nucleus with nucleolus and chromatin,
 * a contractile vacuole with its radiating canals, food vacuoles, small
 * rods and granules. Positions come from `layout` (stable per body), the
 * pen's own rng only jitters the lines, so boil frames agree.
 */

export interface BodyFrame {
  readonly pen: Pen;
  readonly ctx: CanvasRenderingContext2D;
  readonly body: BodyShape;
  /** Body unit → canvas px. */
  readonly at: (x: number, y: number) => Pt;
  /** Units → px. */
  readonly u: (v: number) => number;
  readonly wash: Wash;
}

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** A random spot inside the body, at most `reach` of the way to the membrane. */
export function spotIn(body: BodyShape, rng: Rng, reach: number, r: number): Spot {
  const a = rng() * Math.PI * 2;
  const d = Math.sqrt(rng()) * reach * radiusAt(body, a);
  return { x: Math.cos(a) * d, y: Math.sin(a) * d, r };
}

/** Nucleus sits back and to the upper side, as in the menu painting. */
const NUCLEUS_AT = { angle: -2.35, reach: 0.38, radius: 0.27 } as const;

export function nucleusSpot(body: BodyShape): Spot {
  const r = Math.min(NUCLEUS_AT.radius, radiusAt(body, Math.PI / 2) * 0.55);
  const d = NUCLEUS_AT.reach * radiusAt(body, NUCLEUS_AT.angle);
  return { x: Math.cos(NUCLEUS_AT.angle) * d, y: Math.sin(NUCLEUS_AT.angle) * d * 0.7, r };
}

const circleU = (f: BodyFrame, s: Spot, sx = 1, sy = 1, steps = 26): Pt[] =>
  ellipse(f.at(s.x, s.y).x, f.at(s.x, s.y).y, f.u(s.r * sx), f.u(s.r * sy), steps);

export function drawNucleus(f: BodyFrame, s: Spot, rng: Rng): void {
  const { pen, ctx } = f;
  const shape = circleU(f, s, 1.06, 0.94, 40);
  const c = f.at(s.x, s.y);
  pen.fill(shape, CYTO, 0.9);
  pen.fill(shape, NUCLEUS.wash, 0.42);
  pen.clipped(shape, () => {
    const g = ctx.createRadialGradient(c.x - f.u(s.r * 0.3), c.y - f.u(s.r * 0.3), 0, c.x, c.y, f.u(s.r * 1.1));
    g.addColorStop(0, 'rgba(255,253,246,0.35)');
    g.addColorStop(1, 'rgba(93,72,135,0.38)');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - f.u(s.r * 1.2), c.y - f.u(s.r * 1.2), f.u(s.r * 2.4), f.u(s.r * 2.4));
  });
  // Chromatin: fine stipple and a few threads.
  pen.stipple(shape, Math.round(f.u(s.r) * f.u(s.r) * 0.35), () => 0.5, 0.45, NUCLEUS.deep);
  for (let i = 0; i < 4; i++) {
    const a = rng() * Math.PI * 2;
    const from = { x: c.x + Math.cos(a) * f.u(s.r * 0.6), y: c.y + Math.sin(a) * f.u(s.r * 0.6) };
    const to = { x: c.x + Math.cos(a + 1.4) * f.u(s.r * 0.5), y: c.y + Math.sin(a + 1.4) * f.u(s.r * 0.5) };
    pen.hair([from, { x: (from.x + to.x) / 2 + f.u(0.04), y: (from.y + to.y) / 2 }, to], 0.6, NUCLEUS.deep, 0.5);
  }
  // Nuclear envelope: a double line.
  pen.closed(shape, 1.3, INK);
  pen.hair(circleU(f, s, 0.92, 0.8, 40).concat(circleU(f, s, 0.92, 0.8, 40).slice(0, 1)), 0.55, INK, 0.55);
  // Nucleolus with a shine.
  const n = { x: s.x + s.r * 0.22, y: s.y + s.r * 0.12, r: s.r * 0.3 };
  const nucleolus = circleU(f, n, 1, 1, 20);
  pen.fill(nucleolus, NUCLEUS.deep, 0.85);
  pen.closed(nucleolus, 0.9, INK);
  const h = f.at(n.x - n.r * 0.35, n.y - n.r * 0.35);
  pen.dot(h.x, h.y, f.u(n.r * 0.28), SHINE, 0.9);
}

/** A clear vacuole: paper bubble, fine contour, a crescent of shine. */
export function drawVacuole(f: BodyFrame, s: Spot, food: boolean): void {
  const { pen } = f;
  const shape = circleU(f, s, 1, 0.92, 22);
  pen.fill(shape, CYTO, 0.95);
  pen.fill(shape, f.wash.wash, 0.12);
  if (food) pen.stipple(shape, Math.round(f.u(s.r) * f.u(s.r) * 0.9), () => 0.6, 0.6, '#5f8a33');
  pen.closed(shape, 0.75, INK);
  const c = f.at(s.x, s.y);
  const r = f.u(s.r);
  pen.hair(
    Array.from({ length: 6 }, (_, i) => {
      const a = -2.6 + i * 0.22;
      return { x: c.x + Math.cos(a) * r * 0.62, y: c.y + Math.sin(a) * r * 0.62 };
    }),
    1.1, SHINE, 0.95,
  );
}

/** The contractile vacuole: a star of collecting canals around a clear bubble. */
export function drawContractile(f: BodyFrame, s: Spot): void {
  const { pen } = f;
  const c = f.at(s.x, s.y);
  const canals = 7;
  for (let i = 0; i < canals; i++) {
    const a = (i / canals) * Math.PI * 2 + 0.3;
    const r0 = f.u(s.r);
    const r1 = f.u(s.r * 2.3);
    const line = [0, 0.33, 0.66, 1].map((t) => ({ x: c.x + Math.cos(a + t * 0.15) * (r0 + (r1 - r0) * t), y: c.y + Math.sin(a + t * 0.15) * (r0 + (r1 - r0) * t) }));
    pen.hair(line, 0.6, f.wash.deep, 0.65);
    const end = line[line.length - 1]!;
    pen.dot(end.x, end.y, 0.9, f.wash.deep, 0.6);
  }
  drawVacuole(f, s, false);
}

/** Small rods (mitochondria) and granules scattered through the cytoplasm. */
export function drawGranules(f: BodyFrame, rng: Rng, avoid: readonly Spot[]): void {
  const { pen } = f;
  const clear = (s: Spot): boolean => avoid.every((a) => Math.hypot(a.x - s.x, a.y - s.y) > a.r + s.r + 0.03);
  for (let i = 0; i < 9; i++) {
    const s = spotIn(f.body, rng, 0.78, 0.045);
    if (!clear(s)) continue;
    const a = rng() * Math.PI;
    const c = f.at(s.x, s.y);
    const dx = Math.cos(a) * f.u(s.r);
    const dy = Math.sin(a) * f.u(s.r);
    const rod = [{ x: c.x - dx, y: c.y - dy }, { x: c.x + dx, y: c.y + dy }];
    pen.hair(rod, f.u(0.035), f.wash.wash, 0.7);
    pen.hair(rod, 0.5, INK, 0.6);
  }
  for (let i = 0; i < 34; i++) {
    const s = spotIn(f.body, rng, 0.84, 0.01);
    if (!clear(s)) continue;
    const c = f.at(s.x, s.y);
    const r = f.u(0.008 + rng() * 0.01);
    if (i % 3 === 0) pen.circle(c.x, c.y, r * 1.3, 0.45);
    else pen.dot(c.x, c.y, r, INK, 0.7);
  }
}
