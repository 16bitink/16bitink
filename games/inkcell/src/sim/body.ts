import {
  hitAreas, insideHit, radiusAt, stats, tierSpec, toBody, toWorld, wrapAngle,
  type CellDesign, type CellStats, type HitArea, type Pt,
} from '../design';

/** Anything with a design placed in the world: cells, the player, Whirly's foot. */
export interface Body {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly r: number;
  readonly design: CellDesign;
}

const areaCache = new WeakMap<CellDesign, readonly HitArea[]>();
const statCache = new WeakMap<CellDesign, CellStats>();
const reachCache = new WeakMap<CellDesign, number>();

export function areasOf(design: CellDesign): readonly HitArea[] {
  let a = areaCache.get(design);
  if (!a) areaCache.set(design, (a = hitAreas(design)));
  return a;
}

export function statsOf(design: CellDesign): CellStats {
  let s = statCache.get(design);
  if (!s) statCache.set(design, (s = stats(design)));
  return s;
}

/** Farthest any part reaches past the membrane (radii), for cheap distance rejects. */
export function reachOf(design: CellDesign): number {
  let r = reachCache.get(design);
  if (r === undefined) {
    r = design.parts.reduce((m, p) => Math.max(m, tierSpec(p.kind, p.tier).size), 0);
    reachCache.set(design, r);
  }
  return r;
}

/** Distance from b's centre to its membrane in the direction of world point (wx, wy). */
export function surfaceR(b: Body, wx: number, wy: number): number {
  const p = toBody({ x: wx, y: wy }, b.x, b.y, b.angle, 1);
  return radiusAt(b.design.body, Math.atan2(p.y, p.x)) * b.r;
}

/** Gap between two membranes along the centre line (negative = overlapping). */
export function gap(a: Body, b: Body): number {
  return Math.hypot(b.x - a.x, b.y - a.y) - surfaceR(a, b.x, b.y) - surfaceR(b, a.x, a.y);
}

/** b's membrane points nearest to a (the centre-line point and two either side). */
function nearPoints(a: Body, b: Body): Pt[] {
  const base = Math.atan2(a.y - b.y, a.x - b.x);
  return [0, 0.45, -0.45].map((off) => {
    const dir = base + off;
    const wx = b.x + Math.cos(dir) * b.r * 2;
    const wy = b.y + Math.sin(dir) * b.r * 2;
    const s = surfaceR(b, wx, wy);
    return { x: b.x + Math.cos(dir) * s, y: b.y + Math.sin(dir) * s };
  });
}

/**
 * World contact point when a's hit area touches b's membrane, else null.
 * Circles (spike tips, vents) test against b's surface; arcs (mouths,
 * plates) test b's nearest membrane points inside the arc.
 */
export function areaTouches(a: Body, area: HitArea, b: Body): Pt | null {
  const s = area.shape;
  if (s.kind === 'circle') {
    const c = toWorld({ x: s.x, y: s.y }, a.x, a.y, a.angle, a.r);
    const d = Math.hypot(c.x - b.x, c.y - b.y);
    return d - surfaceR(b, c.x, c.y) <= s.r * a.r ? c : null;
  }
  for (const q of nearPoints(a, b)) {
    const p = toBody(q, a.x, a.y, a.angle, a.r);
    if (insideHit(a.design, area, p.x, p.y)) return q;
  }
  return null;
}

/**
 * True when a small round thing (food) at (x, y) radius fr is in a's mouth
 * arc. Unlike cells, food may sit inside the membrane (the body swam over
 * it): any depth counts, so a bead under the mouth is always eaten.
 */
export function mouthReaches(a: Body, area: HitArea, x: number, y: number, fr: number): boolean {
  const s = area.shape;
  if (s.kind !== 'arc') return false;
  const p = toBody({ x, y }, a.x, a.y, a.angle, a.r);
  const d = Math.hypot(p.x, p.y);
  const f = fr / a.r;
  const phi = Math.atan2(p.y, p.x);
  if (Math.abs(wrapAngle(phi - s.center)) > s.span + Math.asin(Math.min(1, f / Math.max(d, f)))) return false;
  return d - radiusAt(a.design.body, phi) <= s.outer + f;
}

/** Armor (0..1) b's plates give against a hit arriving from world point (wx, wy). */
export function armorToward(b: Body, wx: number, wy: number): number {
  const p = toBody({ x: wx, y: wy }, b.x, b.y, b.angle, 1);
  const phi = Math.atan2(p.y, p.x);
  let best = 0;
  for (const area of areasOf(b.design)) {
    if (area.role !== 'plate' || area.shape.kind !== 'arc') continue;
    if (Math.abs(wrapAngle(phi - area.shape.center)) <= area.shape.span + 0.1) {
      best = Math.max(best, tierSpec(area.part.kind, area.part.tier).effects.armor ?? 0);
    }
  }
  return best;
}

/** World position of a body-space point. */
export const worldOf = (b: Body, p: Pt): Pt => toWorld(p, b.x, b.y, b.angle, b.r);
