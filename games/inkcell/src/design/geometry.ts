import { partSpan, sizeOf } from './bodySize';
import { CATALOGUE, tierSpec } from './catalogue';
import type { BodyShape, CellDesign, PartInstance } from './types';

/**
 * Body-space geometry shared by the sim, the renderer and the editor, so a
 * part is drawn exactly where it acts. The cell faces +x and its outline
 * fits the unit circle; y points down (screen), angles turn from +x to +y.
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

export interface MembranePoint extends Pt {
  /** Outward unit normal. */
  readonly nx: number;
  readonly ny: number;
  /** atan2 of the normal: rotate a part drawn along +x by this to stand it on the membrane. */
  readonly normal: number;
  /** Distance from the centre. */
  readonly r: number;
}

/** How far the front swells over the back per unit of bulge. */
const EGG = 0.2;
/** Long bodies square off towards a rod: superellipse power 2 + ROD × (aspect − 1). */
const ROD = 0.8;
const SAMPLES = 720;
const DERIV_STEP = 1e-4;
/** Spike tip circle radius as a fraction of the spike's length. */
const TIP_FRACTION = 0.28;
/** Vents (jet, toxin): emission circle radius. */
const VENT_RADIUS = 0.16;
/** Mouths and plates also cover this much of the body inside the membrane. */
const ARC_INNER = -0.18;

const rawRadius = (body: BodyShape, phi: number): number => {
  const n = 2 + ROD * (body.aspect - 1);
  const c = Math.abs(Math.cos(phi));
  const s = Math.abs(Math.sin(phi)) * body.aspect;
  return Math.pow(c ** n + s ** n, -1 / n) * (1 + EGG * body.bulge * Math.cos(phi));
};

const scaleCache = new Map<string, number>();
const bodyScale = (body: BodyShape): number => {
  const key = `${body.aspect}|${body.bulge}`;
  const hit = scaleCache.get(key);
  if (hit !== undefined) return hit;
  let max = 0;
  for (let i = 0; i < SAMPLES; i++) max = Math.max(max, rawRadius(body, (i / SAMPLES) * Math.PI * 2));
  scaleCache.set(key, 1 / max);
  return 1 / max;
};

/** Distance from the centre to the membrane at polar angle `phi` (≤ 1). */
export function radiusAt(body: BodyShape, phi: number): number {
  return rawRadius(body, phi) * bodyScale(body);
}

/** The membrane point at polar angle `angle`, with its outward normal. */
export function pointAt(design: Pick<CellDesign, 'body'>, angle: number): MembranePoint {
  const { body } = design;
  const r = radiusAt(body, angle);
  const dr = (radiusAt(body, angle + DERIV_STEP) - radiusAt(body, angle - DERIV_STEP)) / (2 * DERIV_STEP);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // Tangent of p(φ) = r(φ)(cos φ, sin φ); the outward normal is the tangent turned a quarter back.
  const tx = dr * c - r * s;
  const ty = dr * s + r * c;
  const len = Math.hypot(tx, ty) || 1;
  const nx = ty / len;
  const ny = -tx / len;
  return { x: r * c, y: r * s, nx, ny, normal: Math.atan2(ny, nx), r };
}

/** The membrane as a closed polygon (first point at the front, going clockwise on screen). */
export function outline(design: Pick<CellDesign, 'body'>, steps = 96): Pt[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const r = radiusAt(design.body, a);
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });
}

/** Polygon area (shoelace). The unit circle is π. */
export function areaOf(points: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** Wraps an angle into (−π, π]. */
export function wrapAngle(a: number): number {
  const w = Math.atan2(Math.sin(a), Math.cos(a));
  return w === -Math.PI ? Math.PI : w;
}

/** Every drawn and simulated copy of the design's parts (mirrored pairs give two). */
export function partInstances(design: Pick<CellDesign, 'parts'>): PartInstance[] {
  return design.parts.flatMap((p, source) => {
    const one: PartInstance = { kind: p.kind, tier: p.tier, angle: wrapAngle(p.angle), flipped: false, source };
    return p.mirror ? [one, { ...one, angle: wrapAngle(-p.angle), flipped: true }] : [one];
  });
}

export type HitRole = 'mouth' | 'spike' | 'plate' | 'vent' | 'zap';

/** A ring sector on the membrane: polar angle within centre ± span, distance from the membrane within [inner, outer]. */
export interface ArcShape {
  readonly kind: 'arc';
  readonly center: number;
  readonly span: number;
  readonly inner: number;
  readonly outer: number;
}

export interface CircleShape {
  readonly kind: 'circle';
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface HitArea {
  readonly role: HitRole;
  readonly part: PartInstance;
  readonly shape: ArcShape | CircleShape;
}

const arc = (center: number, span: number, outer: number): ArcShape => ({ kind: 'arc', center, span, inner: ARC_INNER, outer });

function areaFor(design: CellDesign, part: PartInstance): HitArea | null {
  const spec = tierSpec(part.kind, part.tier);
  const p = pointAt(design, part.angle);
  const out = (d: number, r: number): CircleShape => ({ kind: 'circle', x: p.x + p.nx * d, y: p.y + p.ny * d, r });
  const role = CATALOGUE[part.kind].diet ? 'mouth' : null;
  // a bigger body only frees room on the membrane: what a part does (a mouth's bite arc, the plates' cover) keeps its full span
  const span = spec.span;
  if (role) return { role, part, shape: arc(part.angle, span, spec.size) };
  switch (part.kind) {
    case 'spike':
      return { role: 'spike', part, shape: out(spec.size * (1 - TIP_FRACTION / 2), spec.size * TIP_FRACTION) };
    case 'plates':
      return { role: 'plate', part, shape: arc(part.angle, span, spec.size) };
    case 'jet':
    case 'toxin':
      return { role: 'vent', part, shape: out(spec.size, VENT_RADIUS) };
    case 'shock':
      return { role: 'zap', part, shape: { kind: 'circle', x: 0, y: 0, r: spec.effects.power ?? 0 } };
    default:
      return null;
  }
}

/** Where each part acts, in body space: mouth arcs, spike tips, plate arcs, vents, the shock's reach. */
export function hitAreas(design: CellDesign): HitArea[] {
  return partInstances(design).flatMap((part) => {
    const area = areaFor(design, part);
    return area ? [area] : [];
  });
}

/** True when body-space point (x, y) is inside the area. */
export function insideHit(design: Pick<CellDesign, 'body'>, area: HitArea, x: number, y: number): boolean {
  const s = area.shape;
  if (s.kind === 'circle') return Math.hypot(x - s.x, y - s.y) <= s.r;
  const phi = Math.atan2(y, x);
  if (Math.abs(wrapAngle(phi - s.center)) > s.span) return false;
  const d = Math.hypot(x, y) - radiusAt(design.body, phi);
  return d >= s.inner && d <= s.outer;
}

/** True when body-space point (x, y) is inside the membrane. */
export function insideBody(design: Pick<CellDesign, 'body'>, x: number, y: number): boolean {
  return Math.hypot(x, y) <= radiusAt(design.body, Math.atan2(y, x));
}

/** Rotates and scales a body-space point into the world (cell at (cx, cy), facing `facing`, radius `scale`). */
export function toWorld(p: Pt, cx: number, cy: number, facing: number, scale: number): Pt {
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  return { x: cx + (p.x * c - p.y * s) * scale, y: cy + (p.x * s + p.y * c) * scale };
}

/** The inverse of toWorld. */
export function toBody(p: Pt, cx: number, cy: number, facing: number, scale: number): Pt {
  const dx = (p.x - cx) / scale;
  const dy = (p.y - cy) / scale;
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}
