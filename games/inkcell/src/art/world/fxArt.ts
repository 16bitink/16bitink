import { ellipse, makeCanvas, Pen, type Pt } from '../pen';
import { PART_WASH } from '../palette';

/**
 * Pen-drawn effect sprites for the play scene, baked once per frame index:
 * the toxin cloud, the bite's snap marks, the ring's sparkle star, the heart
 * that pops off a hurt cell, the shock's spark and the pull swirl's strokes.
 * Same hand as the cells: fine contour, stipple, a flat watercolour wash.
 */
export const FX_KEYS = {
  cloud: (f: number) => `fx-cloud-${f}`,
  snap: 'fx-snap',
  star: 'fx-star',
  heart: 'fx-heart',
  spark: (f: number) => `fx-spark-${f}`,
  swirl: 'fx-swirl',
  bubble: 'fx-bubble',
} as const;

export const FX_FRAMES = 3;
/** Every fx texture is drawn on a square of this side, centred. */
export const FX_PX = 128;

function blob(cx: number, cy: number, r: number, seed: number, lumps = 9): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + 0.12 * Math.sin(a * lumps + seed) + 0.06 * Math.sin(a * 3 - seed * 2);
    pts.push({ x: cx + Math.cos(a) * r * k, y: cy + Math.sin(a) * r * k });
  }
  return pts;
}

/** The toxin cloud is drawn bigger than the other fx: it fills a lot of screen at the zoomed-in view. */
export const CLOUD_PX = 256;

/**
 * The toxin cloud: a billow of overlapping puffs, each a watercolour wash
 * that deepens on its shadow side, a scalloped pen contour round the whole,
 * stipple in the folds and a few droplets of venom hanging in it.
 */
export function cloudCanvas(frame: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(CLOUD_PX, CLOUD_PX);
  const pen = new Pen(ctx, 40 + frame * 13, 1.1);
  const c = CLOUD_PX / 2;
  const R = CLOUD_PX * 0.4;
  const puffs = Array.from({ length: 7 }, (_, i) => {
    const a = i * 0.9 + frame * 0.5 + pen.jitter(0.3);
    const d = i === 0 ? 0 : R * (0.42 + 0.12 * Math.sin(i * 2.1 + frame));
    return { x: c + Math.cos(a) * d, y: c + Math.sin(a) * d * 0.9, r: R * (i === 0 ? 0.62 : 0.42 + 0.1 * Math.cos(i * 1.3 + frame)) };
  });
  const shapes = puffs.map((p, i) => blob(p.x, p.y, p.r, frame * 1.7 + i, 5));
  for (const sh of shapes) pen.fill(sh, PART_WASH.poison.wash, 0.22);
  // each puff's shadow side (lower right), then a light lift on the upper left
  for (const [i, p] of puffs.entries()) {
    pen.fill(blob(p.x + p.r * 0.22, p.y + p.r * 0.25, p.r * 0.7, frame + i * 2, 4), PART_WASH.poison.deep, 0.12);
    pen.fill(blob(p.x - p.r * 0.3, p.y - p.r * 0.32, p.r * 0.35, frame + i * 3, 4), '#fffdf6', 0.18);
  }
  const all = blob(c, c, R * 1.02, frame * 1.7);
  pen.stipple(all, 520, (x, y) => Math.max(0, Math.min(1, 0.15 + ((x - c) + (y - c)) / (R * 2.2))), 0.9, PART_WASH.poison.deep);
  // the scalloped outer contour: each puff's outward arc, pen-weighted
  for (const [i, p] of puffs.entries()) {
    if (i === 0) continue;
    const out = Math.atan2(p.y - c, p.x - c);
    const arc: Pt[] = [];
    for (let k = 0; k <= 12; k++) {
      const a = out - 1.25 + (k / 12) * 2.5;
      arc.push({ x: p.x + Math.cos(a) * p.r, y: p.y + Math.sin(a) * p.r });
    }
    pen.stroke(arc, 1.8, PART_WASH.poison.deep, 0.75);
    // an inner fold line where this puff overlaps the middle one
    const fold = arc.slice(3, 10).map((q) => ({ x: p.x + (q.x - p.x) * 0.55, y: p.y + (q.y - p.y) * 0.55 }));
    pen.hair(fold, 0.9, PART_WASH.poison.deep, 0.35);
  }
  // droplets of venom
  for (let i = 0; i < 6; i++) {
    const a = frame * 0.9 + i * 1.05;
    const d = R * (0.25 + 0.4 * ((i * 37) % 10) / 10);
    const x = c + Math.cos(a) * d;
    const y = c + Math.sin(a) * d;
    const r = 3.5 + (i % 3) * 1.5;
    pen.dot(x, y, r, PART_WASH.poison.deep, 0.55);
    pen.circle(x, y, r, 1.1, PART_WASH.poison.deep);
    pen.dot(x - r * 0.35, y - r * 0.35, r * 0.3, '#fffdf6', 0.9);
  }
  return canvas;
}

/** Three short curved strokes, like a cartoon "snap". */
export function snapCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 7, 0.6);
  const c = FX_PX / 2;
  for (const a of [-0.9, 0, 0.9]) {
    const pts: Pt[] = [];
    for (let s = 0; s <= 6; s++) {
      const d = 22 + s * 5.5;
      pts.push({ x: c + Math.cos(a + s * 0.03) * d, y: c + Math.sin(a + s * 0.03) * d });
    }
    pen.stroke(pts, 4.2 - Math.abs(a));
  }
  return canvas;
}

/** A four-point star with a gold wash: the ring's sparkle. */
export function starCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 11, 0.4);
  const c = FX_PX / 2;
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 50 : 12;
    pts.push({ x: c + Math.cos(a) * r, y: c + Math.sin(a) * r });
  }
  pen.fill(pts, PART_WASH.gold.wash, 0.95);
  pen.closed(pts, 2.2);
  pen.dot(c - 4, c - 6, 3, '#fffdf6');
  return canvas;
}

export function heartCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 13, 0.5);
  const c = FX_PX / 2;
  const pts: Pt[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({ x: c + x * 2.6, y: c + y * 2.6 });
  }
  pen.fill(pts, PART_WASH.pigment.wash, 0.95);
  pen.hatch(pts, 5, 0.8, 0.8, { alpha: 0.35, color: PART_WASH.pigment.deep });
  pen.closed(pts, 2.6);
  pen.fill(ellipse(c - 14, c - 12, 7, 4.5), '#fffdf6', 0.9);
  return canvas;
}

/** A zig-zag spark with a yellow wash (the shock organelle's zap). */
export function sparkCanvas(frame: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 20 + frame, 1.4);
  const c = FX_PX / 2;
  for (let k = 0; k < 3; k++) {
    const a = frame * 1.3 + (k * Math.PI * 2) / 3;
    const pts: Pt[] = [];
    for (let s = 0; s <= 5; s++) {
      const d = 10 + s * 10;
      const side = (s % 2 ? 1 : -1) * 6;
      pts.push({ x: c + Math.cos(a) * d - Math.sin(a) * side, y: c + Math.sin(a) * d + Math.cos(a) * side });
    }
    pen.stroke(pts, 6, PART_WASH.spark.wash, 0.9, false);
    pen.stroke(pts, 1.8);
  }
  return canvas;
}

/** One curled stroke of moving water: Whirly's pull draws many of these around it. */
export function swirlCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 31, 0.5);
  const c = FX_PX / 2;
  const pts: Pt[] = [];
  for (let s = 0; s <= 24; s++) {
    const a = -1.3 + s * 0.11;
    const r = 52 - s * 1.2;
    pts.push({ x: c + Math.cos(a) * r, y: c + Math.sin(a) * r });
  }
  pen.stroke(pts, 2.2, '#3d6774', 0.9, false);
  pen.stroke(pts.map((p) => ({ x: p.x * 0.97 + 2, y: p.y * 0.97 + 2 })), 1, '#3d6774', 0.5, false);
  return canvas;
}

/** A small air bubble with a shine: the dash trail. */
export function bubbleCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(FX_PX, FX_PX);
  const pen = new Pen(ctx, 5, 0.3);
  const c = FX_PX / 2;
  const o = ellipse(c, c, 40, 40, 32);
  pen.fill(o, PART_WASH.water.wash, 0.45);
  pen.closed(o, 2.4, '#3d6774');
  pen.fill(ellipse(c - 13, c - 14, 11, 7), '#fffdf6', 0.95);
  return canvas;
}

export interface FxBake {
  readonly key: string;
  readonly make: () => HTMLCanvasElement;
}

/** Every fx texture, for ensureTexture. */
export function fxBakes(): readonly FxBake[] {
  const frames = Array.from({ length: FX_FRAMES }, (_, f) => f);
  return [
    ...frames.map((f) => ({ key: FX_KEYS.cloud(f), make: () => cloudCanvas(f) })),
    ...frames.map((f) => ({ key: FX_KEYS.spark(f), make: () => sparkCanvas(f) })),
    { key: FX_KEYS.snap, make: snapCanvas },
    { key: FX_KEYS.star, make: starCanvas },
    { key: FX_KEYS.heart, make: heartCanvas },
    { key: FX_KEYS.swirl, make: swirlCanvas },
    { key: FX_KEYS.bubble, make: bubbleCanvas },
  ];
}
