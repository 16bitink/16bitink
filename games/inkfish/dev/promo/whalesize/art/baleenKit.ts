import { PAPER_FILL } from '../../../../src/art/fish/kit';
import { INK, makeCanvas, Pen, type Pt } from '../../../../src/art/pen';
import { BOIL_FPS, BOIL_FRAMES } from '../../../../src/art/textures';
import type { Rng } from '../../../../src/logic/rng';
import { resample, spline } from '../../kraken/whale';

/**
 * The shared brushwork of painter B's baleen whales (gray, bowhead, fin),
 * lifted from foodchain/art/blueWhale.ts so they sit beside it in one hand:
 * curves resampled for the pen, washes laid a little off the outline, soft
 * ragged blotches, a vertical light, the small lidded eye with its
 * catchlight, baked body sheets per line-boil frame at a few sizes, drawn
 * with the tail bending column by column.
 *
 * Every whale here is drawn in its own "local units", snout along +x, belly
 * +y, about 3,000 units chin to fluke tip.
 */

export const pathLength = (pts: readonly Pt[]): number => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y), 0);

/** A smooth curve through points, resampled to even steps of about `spacing` units (the pen wobbles at each one). */
export function curve(points: readonly Pt[], spacing = 16): Pt[] {
  const s = spline(points, 12);
  return resample(s, Math.max(2, Math.round(pathLength(s) / spacing) + 1));
}

export const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, v: number): number => {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** The y of a polyline at x (lines that run along x). */
export function edgeAt(line: readonly Pt[], x: number): number {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!;
    const b = line[i]!;
    if ((a.x - x) * (b.x - x) <= 0) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
  }
  return Math.abs(line[0]!.x - x) < Math.abs(line[line.length - 1]!.x - x) ? line[0]!.y : line[line.length - 1]!.y;
}

/** Rotates p about `pivot` by `a` radians. */
export const rotAbout = (p: Pt, pivot: Pt, a: number): Pt => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dx = p.x - pivot.x;
  const dy = p.y - pivot.y;
  return { x: pivot.x + dx * c - dy * s, y: pivot.y + dx * s + dy * c };
};

export function shapePath(ctx: CanvasRenderingContext2D, shape: readonly Pt[]): void {
  ctx.beginPath();
  shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

export type Stops = readonly (readonly [number, string])[];

/** A vertical gradient over a shape (clipped to it). */
export function shade(ctx: CanvasRenderingContext2D, shape: readonly Pt[], y0: number, y1: number, stops: Stops): void {
  ctx.save();
  shapePath(ctx, shape);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  ctx.fillRect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  ctx.restore();
}

/** Paper, then a wash of `colour`, laid on `off` units below the outline so a sliver of paper shows along the top, where the light is. */
export function washOf(pen: Pen, shape: readonly Pt[], colour: string, alpha: number, off = 0): void {
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    pen.ctx.translate(0, off);
    pen.fill(shape, colour, alpha);
    pen.ctx.translate(0, -off);
  });
}

// ---------------------------------------------------------------- blotches

/** A soft, ragged blotch of pigment (mottling, scars, the white chin's spots). */
export interface Blotch { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number; readonly rot: number; readonly rgb: string; readonly alpha: number; readonly wob: readonly number[]; readonly core: boolean }

export function blotchOf(rng: Rng, x: number, y: number, r: number, rgb: string, alpha: number, core = true, elong = 1): Blotch {
  return {
    x, y, rgb, core,
    rx: r * (1.1 + rng() * 1.2) * elong,
    ry: r * (0.55 + rng() * 0.45),
    rot: (rng() - 0.5) * 0.6,
    alpha: alpha * (0.6 + rng() * 0.6),
    wob: Array.from({ length: 9 }, () => 0.65 + rng() * 0.7),
  };
}

function ring(ctx: CanvasRenderingContext2D, b: Blotch, at: Pt, scale: number): void {
  const pts = b.wob.map((w, i) => {
    const a = (i / b.wob.length) * Math.PI * 2;
    const lx = Math.cos(a) * b.rx * w * scale;
    const ly = Math.sin(a) * b.ry * w * scale;
    return { x: at.x + lx * Math.cos(b.rot) - ly * Math.sin(b.rot), y: at.y + lx * Math.sin(b.rot) + ly * Math.cos(b.rot) };
  });
  const mid = (p: Pt, q: Pt): Pt => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  ctx.beginPath();
  const start = mid(pts[pts.length - 1]!, pts[0]!);
  ctx.moveTo(start.x, start.y);
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % pts.length]!);
    ctx.quadraticCurveTo(p.x, p.y, m.x, m.y);
  });
  ctx.closePath();
}

/** The blotch with its pigment pooled at the edge, like a wash drying, and a paler core. */
export function paintBlotch(ctx: CanvasRenderingContext2D, b: Blotch, at: Pt = b): void {
  ring(ctx, b, at, 1);
  ctx.fillStyle = `rgba(${b.rgb},${b.alpha.toFixed(3)})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(${b.rgb},${(b.alpha * 0.8).toFixed(3)})`;
  ctx.lineWidth = Math.max(1, b.ry * 0.12);
  ctx.stroke();
  if (!b.core) return;
  ring(ctx, b, at, 0.5);
  ctx.fillStyle = `rgba(${b.rgb},${(b.alpha * 0.6).toFixed(3)})`;
  ctx.fill();
}

// ---------------------------------------------------------------- the eye

/** A small whale eye: folds of skin round it, a dark lid, the pupil, a catchlight, the brow catching the light. */
export function drawEye(pen: Pen, eye: { readonly x: number; readonly y: number; readonly r: number }, ink: number, light: string, iris = '#1a1412'): void {
  const { x, y, r } = eye;
  const arc = (pts: readonly Pt[]): Pt[] => curve(pts, 5);
  for (let k = 0; k < 3; k++) {
    const s = 1.7 + k * 0.6;
    pen.hair(arc([{ x: x - r * s, y: y + r * 0.3 }, { x: x - r * 0.1, y: y - r * s * 0.8 }, { x: x + r * s, y }]), 1.2 * ink, INK, 0.5 - k * 0.12);
    pen.hair(arc([{ x: x - r * s * 0.9, y: y + r * 0.6 }, { x, y: y + r * s * 0.7 }, { x: x + r * s * 0.8, y: y + r * 0.4 }]), 1 * ink, INK, 0.36 - k * 0.1);
  }
  const lid = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 13) * Math.PI * 2;
    return { x: x + Math.cos(a) * r * 1.2, y: y + Math.sin(a) * r * 0.75 };
  });
  pen.fill(lid, iris, 1);
  pen.dot(x + r * 0.15, y, r * 0.55, '#05040a', 1);
  pen.dot(x + r * 0.45, y - r * 0.3, r * 0.2, '#f2eee4', 0.85);
  pen.stroke(lid, 2.4 * ink, INK, 1, false);
  pen.stroke(arc([{ x: x - r * 1.6, y: y - r * 0.2 }, { x, y: y - r * 1.3 }, { x: x + r * 1.5, y: y - r * 0.3 }]), 2.6 * ink, INK, 1, false);
  pen.hair(arc([{ x: x - r * 1.3, y: y - r * 1.0 }, { x, y: y - r * 1.9 }, { x: x + r * 1.2, y: y - r * 1.1 }]), 1.6 * ink, light, 0.3);
}

// ---------------------------------------------------------------- baleen

export interface BaleenLook {
  /** Plate length (units) at u along the lip, 0 front .. 1 back. */
  readonly lenAt: (u: number) => number;
  /** Plate colour at u (the fin whale's front right plates are cream). */
  readonly colourAt: (u: number) => string;
  readonly edge: string;
  readonly fringe: string;
  readonly gum: string;
  /** How far the plates lean back from straight down, radians. */
  readonly lean: number;
  readonly count: number;
}

/** Baleen plates hanging along the upper lip (front to back), their tips frayed into bristles, the gum over their roots. */
export function drawBaleen(pen: Pen, upperLip: readonly Pt[], look: BaleenLook, ink: number): void {
  const lip = resample(upperLip, look.count);
  // Straight down, then leaning back (towards -x).
  const dir = { x: -Math.sin(look.lean), y: Math.cos(look.lean) };
  const plates = lip.slice(2, -1).map((root, j) => {
    const u = (j + 2) / (lip.length - 1);
    const len = look.lenAt(u);
    return { root, tip: { x: root.x + dir.x * len, y: root.y + dir.y * len }, len, u };
  });
  for (let i = 1; i < plates.length; i++) {
    const a = plates[i - 1]!;
    const b = plates[i]!;
    pen.fill([a.root, b.root, b.tip, a.tip], look.colourAt(a.u), 0.96);
  }
  plates.forEach((p) => {
    if (pen.rng() < 0.65) pen.hair([lerpPt(p.root, p.tip, 0.05), lerpPt(p.root, p.tip, 0.55 + pen.rng() * 0.35)], (0.6 + pen.rng() * 0.9) * ink, look.edge, 0.3 + pen.rng() * 0.35);
    const d = { x: (p.tip.x - p.root.x) / (p.len || 1), y: (p.tip.y - p.root.y) / (p.len || 1) };
    for (let b = 0; b < 4; b++) {
      const fan = (pen.rng() - 0.35) * 0.7;
      const l = 4 + p.len * (0.08 + pen.rng() * 0.14);
      const start = lerpPt(p.root, p.tip, 0.72 + pen.rng() * 0.26);
      const end = { x: start.x + (d.x * Math.cos(fan) - d.y * Math.sin(fan)) * l, y: start.y + (d.x * Math.sin(fan) + d.y * Math.cos(fan)) * l };
      pen.hair([start, end], (0.5 + pen.rng() * 0.5) * ink, look.fringe, 0.3 + pen.rng() * 0.35);
    }
  });
  pen.hair(lip.slice(1, -1).map((p) => ({ x: p.x, y: p.y + 3 })), 6 * ink, look.gum, 0.85);
}

// ---------------------------------------------------------------- baking and placing

export interface Box { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }
export interface Sheet { readonly canvas: HTMLCanvasElement; readonly res: number; readonly box: Box }

/** Ink is thickened on the small sizes so the outline still reads as a pen line. */
export const inkFor = (res: number): number => Math.max(1, 0.6 / res);

export function bake(box: Box, res: number, paint: (ctx: CanvasRenderingContext2D, ink: number) => void): Sheet {
  const { canvas, ctx } = makeCanvas(Math.ceil((box.x1 - box.x0) * res), Math.ceil((box.y1 - box.y0) * res));
  ctx.scale(res, res);
  ctx.translate(-box.x0, -box.y0);
  paint(ctx, inkFor(res));
  return { canvas, res, box };
}

/** Bakes [size][boil frame] sheets of one painting. */
export function bakeAll(box: Box, sizes: readonly number[], paint: (ctx: CanvasRenderingContext2D, seed: number, ink: number) => void, seedBase: number): Sheet[][] {
  return sizes.map((res) => Array.from({ length: BOIL_FRAMES }, (_, f) => bake(box, res, (c, ink) => paint(c, seedBase + f * 977, ink))));
}

/** The front of a sheet in one piece, the part behind `bendFrom` column by column, each lifted by `flex(x)`. */
export function drawFlexed(ctx: CanvasRenderingContext2D, sheet: Sheet, bendFrom: number, flex: (x: number) => number): void {
  const { canvas: c, res, box } = sheet;
  const k = 1 / res;
  const split = Math.max(0, Math.min(c.width, Math.round((bendFrom - box.x0) * res)));
  ctx.drawImage(c, split, 0, c.width - split, c.height, box.x0 + split * k, box.y0, (c.width - split) * k, c.height * k);
  const step = 4;
  for (let sx = 0; sx < split; sx += step) {
    const w = Math.min(step, split - sx);
    const dy = flex(box.x0 + (sx + w / 2) * k);
    ctx.drawImage(c, sx, 0, w, c.height, box.x0 + sx * k, box.y0 + dy, (w + 0.75) * k, c.height * k);
  }
}

/** The fluke beat: nothing ahead of `from`, swinging up to `wag` units at the tip. */
export function flexOf(from: number, tipX: number, wag: number, phase: number): (x: number) => number {
  return (x) => {
    const b = clamp01((from - x) / (from - tipX));
    return wag * b * b * Math.sin(phase - 2.2 * b) - wag * 0.25 * b * Math.sin(phase);
  };
}

export interface Placed { readonly size: number; readonly ink: number; readonly boil: number }

/**
 * Enters the whale's local frame for the contract (facing right, `len` px
 * from chin to fluke tip, centred on the origin) and picks the baked size
 * for the current device scale.
 */
export function enterLocal(ctx: CanvasRenderingContext2D, len: number, localLen: number, centreX: number, sizes: readonly number[], t: number): Placed {
  const s = len / localLen;
  ctx.scale(s, s);
  ctx.translate(-centreX, 0);
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b);
  const i = sizes.findIndex((r) => r >= scale);
  const size = i < 0 ? sizes.length - 1 : i;
  return { size, ink: inkFor(sizes[size]!), boil: ((Math.floor(Math.max(0, t) * BOIL_FPS) % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES };
}

export const livePen = (ctx: CanvasRenderingContext2D, seed: number, part: number, boil: number, wobble = 1.4): Pen => new Pen(ctx, seed + part * 131 + boil * 977, wobble);

/** Short hairs following the belly's curve, shading the underside (bottom line `bottomAt`, depth `depthAt`). */
export function bellyLines(pen: Pen, from: number, to: number, bottomAt: (x: number) => number, depthAt: (x: number) => number, ink: number, rows = 8, alpha = 0.5): void {
  for (let r = 1; r <= rows; r++) {
    const pts: Pt[] = [];
    for (let x = from - pen.rng() * 40; x >= to + r * 10; x -= 26) pts.push({ x, y: bottomAt(x) - r * 7 * ink * (depthAt(x) / 300) });
    pen.hair(pts, 1.1 * ink, INK, alpha * (1 - r / (rows + 2)));
  }
}

// ---------------------------------------------------------------- the throat behind a dropping jaw

export interface ThroatSpec {
  /** The underside shut: chin .. `end`, where it joins the belly. */
  readonly shut: readonly Pt[];
  /** The jaw's underside, shut: chin .. its back end. */
  readonly under: readonly Pt[];
  /** From the jaw underside's back end along the flank to `end`. */
  readonly root: readonly Pt[];
  readonly pivot: Pt;
  /** How far the full throat bulges past its chord: units plus a share of the chord. */
  readonly balloon: { readonly base: number; readonly perLength: number };
  readonly samples: number;
}

/** The throat: `inner` from the chin along the jaw's underside and the root, `outer` chin to `end` round the outside. */
export interface Throat { readonly inner: readonly Pt[]; readonly outer: readonly Pt[]; readonly shape: readonly Pt[] }

/** Builds a throat that follows the jaw dropped `a` radians about its pivot and fills by `fill` 0..1. */
export function throatOf(spec: ThroatSpec, a: number, fill: number): Throat {
  const end = spec.shut[spec.shut.length - 1]!;
  const from = spec.shut[0]!;
  const len0 = Math.hypot(end.x - from.x, end.y - from.y);
  const d0 = { x: (end.x - from.x) / len0, y: (end.y - from.y) / len0 };
  const profile = spec.shut.map((p) => {
    const rel = { x: p.x - from.x, y: p.y - from.y };
    return { t: (rel.x * d0.x + rel.y * d0.y) / len0, off: rel.x * d0.y - rel.y * d0.x };
  });
  const under = spec.under.map((p) => rotAbout(p, spec.pivot, a));
  const chin = under[0]!;
  const chord = { x: end.x - chin.x, y: end.y - chin.y };
  const len = Math.hypot(chord.x, chord.y);
  const n = { x: chord.y / len, y: -chord.x / len };
  const ratio = len / len0;
  const height = fill * (spec.balloon.base + spec.balloon.perLength * len);
  const outer = resample(
    profile.map(({ t, off }) => {
      const u = clamp01(t);
      const bulge = off * ratio + height * Math.sin(Math.PI * u ** 0.72) ** (0.9 + 1.3 * u);
      return { x: chin.x + chord.x * t + n.x * bulge, y: chin.y + chord.y * t + n.y * bulge };
    }),
    spec.samples,
  );
  const inner = resample([...under, ...spec.root.slice(1)], spec.samples);
  return { inner, outer, shape: [...inner, ...[...outer].reverse()] };
}

/** A line k of the way across the throat (0 its root .. 1 its outside). */
export const acrossThroat = (th: Throat, k: number): Pt[] => th.inner.map((q, i) => lerpPt(q, th.outer[i]!, k));
