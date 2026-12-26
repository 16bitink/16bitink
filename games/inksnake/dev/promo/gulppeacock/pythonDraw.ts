import { INK } from '../../../src/art/palette';
import { withScratch } from '../../../src/art/pen';
import { SNAKE_W } from '../../../src/art/types';
import { drawLip, drawLipShade, lipCurve } from '../gulpturtle/lip';
import { drawSoftShadow } from '../gulpturtle/shadow';
import { ramp } from '../short';
import type { Pt, Sprite } from '../sprites';
import type { PythonCast } from './pythonArt';
import { type JawPoint, type Rig, SNOUT_X, type Station } from './rig';
import { drawColumns } from './slices';
import { FEET_Y, NECK_W, snakeEye, U } from './story';

/** Draws the python in two halves, so the meal can go between: its mouth first, then its skin and jaws (world px, inside the camera's transform). */

/** Where the corner of the mouth meets the jaws, and how far back its middle is pulled, px behind the snout. */
const CORNER = 25 * U;
const CORNER_BACK = 43 * U;

const path = (ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
};
const jawAt = (jaw: readonly JawPoint[], d: number): JawPoint => jaw.reduce((best, j) => (Math.abs(j.d - d) < Math.abs(best.d - d) ? j : best));
/** How far the mouth is open, 0 .. 1: over it the lips part and the corner's skin shows. */
const openness = (rig: Rig): number => ramp(rig.gape, 12, 80);

function cornerOf(rig: Rig): readonly Pt[] {
  const [u, l] = [jawAt(rig.upper, CORNER).lip, jawAt(rig.lower, CORNER).lip];
  const [bu, bl] = [jawAt(rig.upper, CORNER_BACK).lip, jawAt(rig.lower, CORNER_BACK).lip];
  return lipCurve(l, { x: (bu.x + bl.x) / 2, y: (bu.y + bl.y) / 2 }, u);
}
/** A jaw's lip line from the corner of the mouth to the snout. */
const lipLine = (jaw: readonly JawPoint[]): readonly Pt[] => jaw.filter((j) => j.d <= CORNER).map((j) => j.lip);

/** The body's shadow, thrown on the ground: further under the held-up neck. */
export function drawPythonShadow(ctx: CanvasRenderingContext2D, rig: Rig): void {
  const near = rig.body.filter((s) => s.d > 1250);
  drawSoftShadow(ctx, [...near.map((s) => s.top), ...[...near].reverse().map((s) => s.bottom)], NECK_W);
  // The held-up neck's shadow lies flat on the ground below it, pointed under the snout.
  const held = rig.body.filter((s) => s.d > 30 && s.d < 1250);
  const half = (s: Station): number => 0.2 * Math.hypot(s.top.x - s.bottom.x, s.top.y - s.bottom.y) * ramp(s.d, 0, 420);
  const ground = (s: Station): number => Math.max(FEET_Y + 6, s.p.y + 60);
  const far = 6000;
  ctx.save();
  ctx.shadowColor = 'rgba(50,24,30,0.5)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = far;
  ctx.fillStyle = '#000';
  path(ctx, [...held.map((s) => ({ x: s.p.x - far, y: ground(s) - half(s) })), ...[...held].reverse().map((s) => ({ x: s.p.x - far, y: ground(s) + half(s) }))]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMouth(ctx: CanvasRenderingContext2D, rig: Rig): void {
  const alpha = openness(rig);
  if (alpha <= 0) return;
  const [upper, lower] = [lipLine(rig.upper), lipLine(rig.lower)];
  const corner = cornerOf(rig);
  const back = corner[12]!;
  const front = rig.snout;
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, '#3c1218');
  g.addColorStop(0.3, '#7e323c');
  g.addColorStop(0.7, '#cf7f86');
  g.addColorStop(1, '#eeb9b2');
  const tips = [upper[upper.length - 1]!, lower[lower.length - 1]!] as const;
  const dip = { x: front.x - rig.forward.x * 70, y: (tips[0].y + tips[1].y) / 2 };
  ctx.save();
  ctx.globalAlpha = alpha;
  path(ctx, [...corner, ...upper]);
  ctx.quadraticCurveTo(dip.x, dip.y, tips[1].x, tips[1].y);
  [...lower].reverse().forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // The gums' soft rolls along each lip, and ribs in the roof.
  for (const [line, s] of [[upper, 1], [lower, -1]] as const) {
    for (const [w, colour] of [[30, '#e8a8a4'], [12, '#f6ccc4']] as const) {
      path(ctx, line.map((p) => ({ x: p.x, y: p.y + s * 4 })));
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Keeps the meal between the jaws and past their tips. `under` also lets it show below the chin (the legs, still outside). */
export function clipMeal(ctx: CanvasRenderingContext2D, rig: Rig, under = false): void {
  const [upper, lower] = [lipLine(rig.upper), lipLine(rig.lower)];
  const [tu, tl] = [upper[upper.length - 1]!, lower[lower.length - 1]!];
  const far = 5000;
  path(ctx, [
    ...cornerOf(rig), ...upper, { x: tu.x, y: tu.y - far }, { x: tu.x - far, y: tu.y - far }, { x: tl.x - far, y: tl.y + far },
    ...(under ? [{ x: tl.x + 260, y: tl.y + far }, { x: tl.x + 260, y: tl.y }] : [{ x: tl.x, y: tl.y + far }]), ...[...lower].reverse(),
  ]);
  ctx.closePath();
  ctx.clip();
}

function swellShade(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, 0, SNAKE_W);
  g.addColorStop(0, 'rgba(30,20,12,0.5)');
  g.addColorStop(0.14, 'rgba(30,20,12,0.1)');
  g.addColorStop(0.32, 'rgba(255,244,214,0.3)');
  g.addColorStop(0.55, 'rgba(255,244,214,0.02)');
  g.addColorStop(0.82, 'rgba(30,20,12,0.26)');
  g.addColorStop(1, 'rgba(30,20,12,0.62)');
  return g;
}

/** A point `by` px in from the body's edge. */
function inwards(s: Station, side: 'top' | 'bottom', by: number): Pt {
  const e = s[side];
  const len = Math.hypot(s.p.x - e.x, s.p.y - e.y) || 1;
  return { x: e.x + ((s.p.x - e.x) * by) / len, y: e.y + ((s.p.y - e.y) * by) / len };
}

/** The skin, its own pattern stretched wherever the meal stretches it. */
function drawSkin(ctx: CanvasRenderingContext2D, cast: PythonCast, rig: Rig, boil: number): void {
  const body = rig.body.filter((s) => s.d >= CORNER - 5);
  let u = 0;
  const cols = body.map((s, i) => {
    if (i > 0) u += (s.d - body[i - 1]!.d) / U / ((s.stretch + body[i - 1]!.stretch) / 2);
    return { u, top: s.top, bottom: s.bottom };
  });
  const strip = cast.strip;
  const canvas = strip.frames[boil % strip.frames.length]!;
  const open = openness(rig);
  const front = open > 0 ? cornerOf(rig) : [];
  // In front of the hinge the jaws' own art is the outline: the skin only fills in between them, back from the corner.
  const skin = body.filter((s) => s.d >= 37 * U);
  const outline = [...skin.map((s) => s.top), ...[...skin].reverse().map((s) => s.bottom), ...front];
  ctx.save();
  path(ctx, outline);
  ctx.closePath();
  ctx.clip();
  const shade = swellShade(ctx);
  drawColumns(ctx, { canvas, res: strip.res, v0: 0.25, v1: SNAKE_W - 0.25, period: strip.period }, cols, 0.9, (i, du) => {
    const k = Math.min(1, (body[i]!.stretch - 1) * 1.8);
    if (k <= 0.02) return;
    ctx.globalAlpha = 0.16 * k;
    ctx.fillStyle = '#f0e6c0';
    ctx.fillRect(0, 0, du, SNAKE_W);
    ctx.globalAlpha = k;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, du, SNAKE_W);
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  // Its contour, firmer where it's lit less, and finer to the tail.
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (const [side, w] of [['top', 6], ['bottom', 7.5]] as const) {
    for (let i = 1; i < body.length; i++) {
      const s = body[i]!;
      if (s.d < 36 * U || s.d > 2500) continue;
      const width = w * ramp(s.d, 35 * U, 46 * U) * (1 - ramp(s.d, 1500, 2500)) + 0.5;
      path(ctx, [inwards(body[i - 1]!, side, width / 2), inwards(s, side, width / 2)]);
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
}

/** Where the jaws' art melts into the skin behind it, px behind the snout: from, to. */
const MELT = { from: 36 * U, to: 53 * U } as const;

/** The jaw's art laid along its curve, on a layer of its own. */
function layJaw(layer: CanvasRenderingContext2D, sprite: Sprite, boil: number, jaw: readonly JawPoint[], side: 'upper' | 'lower'): void {
  const half = sprite.frame / 2;
  // The band of art off the lip's axis: the skull above it, the chin below it, and a little past the lip.
  const [away, past] = side === 'upper' ? [17, 6] : [13, 5];
  const cols = jaw.map((j) => {
    const far = { x: j.lip.x + j.out.x * away * U * j.share, y: j.lip.y + j.out.y * away * U * j.share };
    const near = { x: j.lip.x - j.out.x * past * U * j.share, y: j.lip.y - j.out.y * past * U * j.share };
    return { u: half + SNOUT_X - j.d / U, top: side === 'upper' ? far : near, bottom: side === 'upper' ? near : far };
  });
  // The rounded tip of the snout runs on past the last column.
  const last = cols[cols.length - 1]!;
  const prev = cols[cols.length - 3]!;
  const run = (a: Pt, b: Pt): Pt => ({ x: a.x + (a.x - b.x) * 0.8, y: a.y + (a.y - b.y) * 0.8 });
  const tip = { u: last.u + (last.u - prev.u) * 0.8, top: run(last.top, prev.top), bottom: run(last.bottom, prev.bottom) };
  const band = side === 'upper' ? { v0: half - away, v1: half + past } : { v0: half - past, v1: half + away };
  drawColumns(layer, { canvas: sprite.frames[boil % sprite.frames.length]!, res: sprite.res, ...band }, [...cols, tip], 1.2);
}

/** Melts the laid jaw's back into the neck and, with the mouth open, its lip line behind the corner. */
function meltJaw(layer: CanvasRenderingContext2D, rig: Rig, jaw: readonly JawPoint[], open: number): void {
  const at = (d: number): Pt => ({ x: rig.snout.x - rig.forward.x * d, y: rig.snout.y - rig.forward.y * d });
  const [a, b] = [at(MELT.from), at(MELT.to)];
  const g = layer.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  layer.globalCompositeOperation = 'destination-out';
  layer.fillStyle = g;
  layer.fillRect(rig.snout.x - 1500, rig.snout.y - 1500, 3000, 3000);
  if (open <= 0) return;
  layer.globalAlpha = open;
  layer.filter = 'blur(12px)';
  layer.lineWidth = 88;
  layer.lineCap = 'round';
  // The art's lip line droops a little past the lip towards its back: the wash sits over it there.
  path(layer, jaw.filter((j) => j.d > CORNER + 62).map((j) => ({ x: j.lip.x - j.out.x * 3 * U * j.share, y: j.lip.y - j.out.y * 3 * U * j.share })));
  layer.stroke();
}

function drawJaw(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, rig: Rig, side: 'upper' | 'lower'): void {
  const { width, height } = ctx.canvas;
  withScratch(width, height, (layer, canvas) => {
    layer.setTransform(ctx.getTransform());
    layJaw(layer, sprite, boil, rig[side], side);
    meltJaw(layer, rig, rig[side], openness(rig));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  });
}

/** The skin and the jaws, over whatever is in the mouth. */
export function drawPython(ctx: CanvasRenderingContext2D, cast: PythonCast, rig: Rig, t: number, boil: number): void {
  const corner = cornerOf(rig);
  const wide = ramp(rig.gape, 60, 170);
  if (wide > 0) {
    ctx.save();
    clipMeal(ctx, rig);
    drawLipShade(ctx, corner, 1, wide);
    ctx.restore();
  }
  drawSkin(ctx, cast, rig, boil);
  if (wide > 0) drawLip(ctx, corner, rig.forward, 0.85, wide);
  drawJaw(ctx, cast.lower, boil, rig, 'lower');
  drawJaw(ctx, cast.upper[snakeEye(t)], boil, rig, 'upper');
}
