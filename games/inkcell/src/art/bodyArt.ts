import { bodyHash } from '../design/hash';
import { pointAt, radiusAt } from '../design/geometry';
import type { CellDesign } from '../design/types';
import { createRng } from '../sim/rng';
import { drawContractile, drawGranules, drawNucleus, drawVacuole, nucleusSpot, spotIn, type BodyFrame, type Spot } from './bodyDetail';
import { drawPattern } from './bodyPattern';
import { baked } from './canvasCache';
import { CYTO, SHINE, UNIT_PX, WASHES } from './palette';
import { INK, Pen, pathOf, type Pt } from './pen';

/**
 * The body texture of a design: cytoplasm wash pooled at the edge, the
 * pattern, stipple denser towards the membrane, organelles, a hatched shadow
 * crescent, the double membrane line with its pellicle ticks, and a gouache
 * highlight. Facing +x, centred, BODY_TEX px square.
 */

/** Margin around the unit circle in the body texture (units), for wobble. */
const BODY_MARGIN = 0.06;
export const BODY_TEX = Math.ceil(2 * (1 + BODY_MARGIN) * UNIT_PX);
const C = BODY_TEX / 2;
const OUTLINE_STEPS = 160;
/** Membrane: thickness between the two lines (units), tick spacing (steps). */
const MEMBRANE = { gap: 0.045, outer: 2.5, inner: 0.8, tickEvery: 2 } as const;
/** Stipple: dots per px² of body, and how sharply they gather at the edge. */
const STIPPLE = { density: 0.06, power: 3.2, floor: 0.06 } as const;
/** The shadow crescent: offset of the lit copy of the outline (units). */
const SHADE_SHIFT = { x: -0.16, y: -0.2 } as const;

export const bodyKey = (design: Pick<CellDesign, 'body' | 'ink' | 'pattern' | 'trim' | 'size'>, frame: number): string =>
  `cell-body-${bodyHash(design)}${design.trim && design.trim !== 'none' ? `-${design.trim}` : ''}${design.size && design.size > 1 ? `-s${design.size}` : ''}-${frame}`;

const at = (x: number, y: number): Pt => ({ x: C + x * UNIT_PX, y: C + y * UNIT_PX });
const u = (v: number): number => v * UNIT_PX;

function membrane(design: CellDesign, inset: number): Pt[] {
  return Array.from({ length: OUTLINE_STEPS }, (_, i) => {
    const p = pointAt(design, (i / OUTLINE_STEPS) * Math.PI * 2);
    return at(p.x - p.nx * inset, p.y - p.ny * inset);
  });
}

function wash(f: BodyFrame, shape: readonly Pt[], rng: () => number): void {
  const { pen, ctx } = f;
  pen.fill(shape, CYTO, 1);
  pen.clipped(shape, () => {
    // A slightly misregistered first wash, then pigment pooled along the edge.
    ctx.translate(1.5, 1);
    pen.fill(shape, f.wash.wash, 0.3);
    ctx.translate(-1.5, -1);
    const g = ctx.createRadialGradient(C - u(0.25), C - u(0.3), u(0.1), C, C, u(1.05));
    g.addColorStop(0, 'rgba(255,253,246,0.5)');
    g.addColorStop(0.65, 'rgba(255,253,246,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, BODY_TEX, BODY_TEX);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = f.wash.wash;
    ctx.lineWidth = u(0.16);
    pathOf(ctx, shape);
    ctx.stroke();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = f.wash.deep;
    ctx.lineWidth = u(0.05);
    ctx.stroke();
    ctx.restore();
    // Granulation: faint blooms where the pigment settled.
    for (let i = 0; i < 16; i++) {
      const s = spotIn(f.body, rng, 0.95, 0.05 + rng() * 0.12);
      const c = at(s.x, s.y);
      pen.dot(c.x, c.y, u(s.r), f.wash.deep, 0.035 + rng() * 0.03);
    }
  });
}

function shade(f: BodyFrame, shape: readonly Pt[]): void {
  const { ctx, pen } = f;
  ctx.save();
  pathOf(ctx, shape);
  ctx.clip();
  // Clip again to the part of the body the lit copy does not cover: the crescent.
  ctx.beginPath();
  ctx.rect(0, 0, BODY_TEX, BODY_TEX);
  shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + u(SHADE_SHIFT.x), p.y + u(SHADE_SHIFT.y)) : ctx.lineTo(p.x + u(SHADE_SHIFT.x), p.y + u(SHADE_SHIFT.y))));
  ctx.closePath();
  ctx.clip('evenodd');
  pen.fill(shape, f.wash.deep, 0.1);
  pen.hatch(shape, 2.4, -0.8, 0.45, { alpha: 0.42 });
  ctx.restore();
}

function membraneLines(f: BodyFrame, outer: readonly Pt[], inner: readonly Pt[]): void {
  const { pen } = f;
  for (let i = 0; i < outer.length; i += MEMBRANE.tickEvery) pen.hair([outer[i]!, inner[i]!], 0.45, INK, 0.3);
  pen.hair([...inner, inner[0]!], MEMBRANE.inner, INK, 0.6);
  pen.closed(outer, MEMBRANE.outer, INK);
}

/**
 * A bigger body (size II, III) wears a thicker, folded membrane: one more inner wall per size, with short
 * pleat ticks between, so the cell reads as grown, not as its parts shrunk.
 */
function bodyFolds(f: BodyFrame, design: CellDesign, inner: readonly Pt[]): void {
  const size = design.size ?? 1;
  let outer = inner;
  for (let k = 1; k < size; k++) {
    const wall = membrane(design, MEMBRANE.gap * (1 + k * 1.3));
    for (let i = k % 2; i < wall.length; i += MEMBRANE.tickEvery) f.pen.hair([outer[i]!, wall[i]!], 0.6, INK, 0.5);
    f.pen.hair([...wall, wall[0]!], MEMBRANE.inner * 1.8, INK, 0.8);
    outer = wall;
  }
}

/** Hydra's gift: a frost-white double edge just outside the membrane with tiny ice teeth. */
function frostTrim(f: BodyFrame, design: CellDesign): void {
  const { pen } = f;
  const rim = (out: number): Pt[] => Array.from({ length: OUTLINE_STEPS + 1 }, (_, i) => {
    const p = pointAt(design, ((i % OUTLINE_STEPS) / OUTLINE_STEPS) * Math.PI * 2);
    return at(p.x + p.nx * out, p.y + p.ny * out);
  });
  pen.hair(rim(0.026), 2.4, '#dff0f7', 0.9);
  pen.hair(rim(0.026), 0.5, '#6f9fb8', 0.7);
  pen.hair(rim(0.012), 1, SHINE, 0.9);
  const step = 6;
  for (let i = 0; i < OUTLINE_STEPS; i += step) {
    const a = (i / OUTLINE_STEPS) * Math.PI * 2;
    const b = ((i + step) / OUTLINE_STEPS) * Math.PI * 2;
    const m = ((i + step / 2) / OUTLINE_STEPS) * Math.PI * 2;
    const pa = pointAt(design, a);
    const pb = pointAt(design, b);
    const pm = pointAt(design, m);
    const h = i % (step * 2) === 0 ? 0.062 : 0.04;
    const tooth = [at(pa.x + pa.nx * 0.012, pa.y + pa.ny * 0.012), at(pm.x + pm.nx * h, pm.y + pm.ny * h), at(pb.x + pb.nx * 0.012, pb.y + pb.ny * 0.012)];
    pen.fill(tooth, '#eef8fc', 0.95);
    pen.hair([...tooth, tooth[0]!], 0.55, '#4f7e98', 0.8);
  }
}

/** Gold ink glints: a few short gouache streaks and a four-point sparkle, like leaf. */
function goldGlint(f: BodyFrame): void {
  const { pen } = f;
  for (const [x, y, len] of [[-0.45, -0.52, 0.16], [0.05, -0.7, 0.1], [0.5, 0.18, 0.13], [-0.1, 0.42, 0.09]] as const) {
    pen.hair([f.at(x, y), f.at(x + len * 0.7, y + len * 0.5)], 1.7, SHINE, 0.7);
  }
  const s = f.at(0.42, -0.4);
  pen.hair([{ x: s.x - 5, y: s.y }, { x: s.x + 5, y: s.y }], 0.9, SHINE, 0.95);
  pen.hair([{ x: s.x, y: s.y - 5 }, { x: s.x, y: s.y + 5 }], 0.9, SHINE, 0.95);
  pen.dot(s.x, s.y, 1.6, SHINE, 0.95);
}

function highlight(f: BodyFrame): void {
  const arc = Array.from({ length: 12 }, (_, i) => {
    const a = -2.55 + i * 0.09;
    const r = radiusAt(f.body, a) * 0.86;
    return at(Math.cos(a) * r, Math.sin(a) * r);
  });
  f.pen.hair(arc, 2.2, SHINE, 0.85);
  const a = -1.35;
  const r = radiusAt(f.body, a) * 0.85;
  const d = at(Math.cos(a) * r, Math.sin(a) * r);
  f.pen.dot(d.x, d.y, 1.6, SHINE, 0.85);
}

function organelles(f: BodyFrame, layoutSeed: number): void {
  const rng = createRng(layoutSeed);
  const nucleus = nucleusSpot(f.body);
  const contractile = { x: -0.55 * radiusAt(f.body, Math.PI), y: 0.22 * radiusAt(f.body, Math.PI / 2), r: 0.07 };
  const taken: Spot[] = [nucleus, { ...contractile, r: contractile.r * 2.4 }];
  for (let i = 0, tries = 0; i < 4 && tries < 40; tries++) {
    const s = spotIn(f.body, rng, 0.66, 0.05 + rng() * 0.06);
    if (taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < t.r + s.r + 0.04)) continue;
    taken.push(s);
    drawVacuole(f, s, i % 2 === 1);
    i++;
  }
  drawGranules(f, rng, taken);
  drawContractile(f, contractile);
  drawNucleus(f, nucleus, rng);
}

/** Draws one boil frame of the body into a BODY_TEX square canvas. */
export function drawBody(ctx: CanvasRenderingContext2D, design: CellDesign, frame: number): void {
  const layoutSeed = parseInt(bodyHash(design), 16);
  const pen = new Pen(ctx, layoutSeed + 977 * (frame + 1), 0.5);
  const f: BodyFrame = { pen, ctx, body: design.body, at, u, wash: WASHES[design.ink] };
  const outer = membrane(design, 0);
  const inner = membrane(design, MEMBRANE.gap);
  wash(f, outer, createRng(layoutSeed ^ 0x5bd1));
  pen.clipped(outer, () => drawPattern(f, design.pattern, createRng(layoutSeed ^ 0x2c9)));
  const area = Math.PI * u(1) * u(1) * radiusAt(design.body, Math.PI / 2);
  pen.stipple(inner, Math.round(area * STIPPLE.density), (x, y) => {
    const dx = (x - C) / UNIT_PX;
    const dy = (y - C) / UNIT_PX;
    const t = Math.hypot(dx, dy) / radiusAt(design.body, Math.atan2(dy, dx));
    return STIPPLE.floor + (1 - STIPPLE.floor) * Math.pow(t, STIPPLE.power);
  }, 0.5);
  organelles(f, layoutSeed);
  shade(f, outer);
  highlight(f);
  membraneLines(f, outer, inner);
  bodyFolds(f, design, inner);
  if (design.ink === 'gold') goldGlint(f);
  if (design.trim === 'frost') frostTrim(f, design);
}

/** One body frame as a canvas (baked once per body shape, ink, pattern and frame). */
export function bodyCanvas(design: CellDesign, frame: number): HTMLCanvasElement {
  return baked(bodyKey(design, frame), BODY_TEX, BODY_TEX, (ctx) => drawBody(ctx, design, frame));
}
