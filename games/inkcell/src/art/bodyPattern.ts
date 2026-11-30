import { radiusAt } from '../design/geometry';
import type { Pattern } from '../design/types';
import type { Rng } from '../sim/rng';
import { spotIn, type BodyFrame } from './bodyDetail';
import { SHINE } from './palette';
import { ellipse, INK, type Pt } from './pen';

/**
 * Body patterns, drawn in the wash's deep pigment and fine ink so they read
 * as part of the same plate: spots of stipple, curved bands, or concentric
 * rings following the outline.
 */

const SPOTS = { count: 9, min: 0.07, spread: 0.07, reach: 0.8 } as const;
const STRIPES = { gap: 0.3, width: 0.09, bow: 0.22 } as const;
const RINGS = [0.78, 0.58] as const;

function spots(f: BodyFrame, rng: Rng): void {
  for (let i = 0; i < SPOTS.count; i++) {
    const s = spotIn(f.body, rng, SPOTS.reach, SPOTS.min + rng() * SPOTS.spread);
    const c = f.at(s.x, s.y);
    const shape = ellipse(c.x, c.y, f.u(s.r), f.u(s.r * 0.85), 18);
    f.pen.fill(shape, f.wash.deep, 0.16);
    f.pen.stipple(shape, Math.round(f.u(s.r) * f.u(s.r) * 0.55), () => 0.7, 0.5, f.wash.deep);
  }
}

function stripes(f: BodyFrame): void {
  for (let x = -0.9; x <= 0.9; x += STRIPES.gap) {
    const band = (dx: number): Pt[] =>
      Array.from({ length: 15 }, (_, i) => {
        const y = -1 + (i / 14) * 2;
        return f.at(x + dx - STRIPES.bow * (1 - y * y), y);
      });
    const left = band(-STRIPES.width / 2);
    const right = band(STRIPES.width / 2);
    f.pen.fill([...left, ...right.reverse()], f.wash.deep, 0.17);
    f.pen.hair(band(-STRIPES.width / 2), 0.55, f.wash.deep, 0.75);
    f.pen.hair(band(STRIPES.width / 2), 0.45, INK, 0.35);
  }
}

function rings(f: BodyFrame): void {
  RINGS.forEach((scale, i) => {
    const ring = Array.from({ length: 72 }, (_, j) => {
      const a = (j / 72) * Math.PI * 2;
      const r = radiusAt(f.body, a) * scale;
      return f.at(Math.cos(a) * r, Math.sin(a) * r);
    });
    const inner = ring.map((p) => ({ x: p.x, y: p.y }));
    f.pen.stroke([...ring, ring[0]!], f.u(0.05), f.wash.deep, 0.14, false);
    // A dotted engraved line along each ring.
    inner.forEach((p, j) => {
      if (j % 2 === i % 2) f.pen.dot(p.x, p.y, 0.75, f.wash.deep, 0.75);
    });
  });
}

/** Round, solid dots (not stipple's grain): pigment spots with a fine contour and a shine, no two touching. */
function bigSpots(f: BodyFrame, rng: Rng): void {
  const taken: { x: number; y: number; r: number }[] = [];
  for (let tries = 0; taken.length < 11 && tries < 90; tries++) {
    const s = spotIn(f.body, rng, 0.84, 0.075 + rng() * 0.065);
    if (taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < t.r + s.r + 0.05)) continue;
    taken.push(s);
    const c = f.at(s.x, s.y);
    const shape = ellipse(c.x, c.y, f.u(s.r), f.u(s.r * 0.94), 22);
    f.pen.fill(shape, f.wash.deep, 0.5);
    f.pen.closed(shape, 0.8, f.wash.deep);
    f.pen.dot(c.x - f.u(s.r * 0.3), c.y - f.u(s.r * 0.32), f.u(s.r * 0.2), SHINE, 0.6);
  }
}

/** Overlapping rounded scales like a pinecone: rows of arcs, each row tucked under the one above. */
function scales(f: BodyFrame): void {
  const w = 0.3;
  const rows = Math.round(2 / (w * 0.72));
  for (let row = 0; row < rows; row++) {
    const y = -1 + row * w * 0.72;
    const shift = row % 2 ? w / 2 : 0;
    for (let x = -1.1 + shift; x <= 1.1; x += w) {
      const arc = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI;
        return f.at(x + Math.cos(a) * (w / 2), y + Math.sin(a) * w * 0.62);
      });
      f.pen.fill([...arc, f.at(x + w / 2, y), f.at(x - w / 2, y)], f.wash.deep, 0.1);
      f.pen.hair(arc, 0.6, f.wash.deep, 0.8);
      f.pen.hair(arc.slice(2, 9).map((p) => ({ x: p.x, y: p.y - f.u(0.035) })), 0.4, INK, 0.28);
    }
  }
}

/** Fine white crystal veins growing in from the edge, each with a few side shoots. */
function frost(f: BodyFrame, rng: Rng): void {
  const veins = 15;
  for (let i = 0; i < veins; i++) {
    const a = (i / veins) * Math.PI * 2 + rng() * 0.2;
    const reach = 0.5 + rng() * 0.25;
    const along = (t: number, off = 0): Pt => {
      const r = radiusAt(f.body, a) * (1 - t * reach);
      return f.at(Math.cos(a) * r + Math.sin(a) * off, Math.sin(a) * r - Math.cos(a) * off);
    };
    const stem = [0, 0.25, 0.5, 0.75, 1].map((t) => along(t, Math.sin(t * 5 + i) * 0.015));
    f.pen.hair(stem, 2.2, '#5f8fb2', 0.55);
    f.pen.hair(stem, 1.1, SHINE, 1);
    for (const t of [0.3, 0.55, 0.8]) {
      for (const side of [-1, 1]) {
        const base = along(t);
        const tip = along(t + 0.12, side * 0.09 * (1 - t * 0.5));
        f.pen.hair([base, tip], 1.5, '#5f8fb2', 0.45);
        f.pen.hair([base, tip], 0.8, SHINE, 1);
      }
    }
  }
}

/** A dinoflagellate's light: a soft pale core and sparkles with halos (the pulse itself is the boil's flicker). */
function glow(f: BodyFrame, rng: Rng): void {
  const { ctx } = f;
  const c = f.at(0, 0);
  const g = ctx.createRadialGradient(c.x, c.y, f.u(0.05), c.x, c.y, f.u(0.95));
  g.addColorStop(0, 'rgba(236,255,244,0.85)');
  g.addColorStop(0.5, 'rgba(176,240,222,0.4)');
  g.addColorStop(1, 'rgba(176,240,222,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.x * 2, c.y * 2);
  for (let i = 0; i < 12; i++) {
    const s = spotIn(f.body, rng, 0.85, 0.02 + rng() * 0.03);
    const p = f.at(s.x, s.y);
    f.pen.dot(p.x, p.y, f.u(s.r * 2.6), '#bff6e6', 0.3);
    f.pen.dot(p.x, p.y, f.u(s.r), SHINE, 0.95);
  }
}

/** Draws the pattern (body clip is set by the caller). */
export function drawPattern(f: BodyFrame, pattern: Pattern, rng: Rng): void {
  if (pattern === 'spots') bigSpots(f, rng);
  else if (pattern === 'scales') scales(f);
  else if (pattern === 'frost') frost(f, rng);
  else if (pattern === 'glow') glow(f, rng);
  else if (pattern === 'stipple') spots(f, rng);
  else if (pattern === 'stripes') stripes(f);
  else if (pattern === 'rings') rings(f);
}
