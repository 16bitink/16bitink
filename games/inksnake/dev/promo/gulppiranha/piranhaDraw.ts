import { INK, RED } from '../../../src/art/palette';
import { makeCanvas } from '../../../src/art/pen';
import { drawTextLine } from '../captions';
import { VIDEO } from '../short';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { toScreen, type View } from '../gulpcapy/camera';
import { WATER_DROP } from '../gulpturtle/turtleLimbs';
import { BODY_AT, PEC_AT, PER_ART, PIRANHA_BODY, PIRANHA_PEC, PIRANHA_TAIL } from './piranhaArt';
import { LOWER_LIP, PEDUNCLE_A, UPPER_LIP } from './shape';
import { type FishPose, placeOn } from './story';
import { alarmAt, chompAt, dropsAt, knockAt, splashAt } from './words';

/** Draws the piranha, the water it's torn from, the bite's knock lines and "CHOMP", and its "!" (story.ts has the poses). */

/** The fish is drawn whole on its own layer first, so it can turn, sink under the water and flash as one. */
const MARGIN = 40;

export interface FishCast {
  readonly shut: Sprite;
  readonly open: Sprite;
  readonly bite: Sprite;
  readonly tail: Sprite;
  readonly pec: Sprite;
  readonly drop: Sprite;
  readonly layer: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
  /** The jaws' patch of the layer, laid back over the snake's lip while it bites. */
  readonly patch: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
}

export function bakeFish(): FishCast {
  return {
    shut: bakeSprite(PIRANHA_BODY, 'shut', 7, 610),
    open: bakeSprite(PIRANHA_BODY, 'open', 7, 610),
    bite: bakeSprite(PIRANHA_BODY, 'bite', 7, 610),
    tail: bakeSprite(PIRANHA_TAIL, 'tail', 7, 620),
    pec: bakeSprite(PIRANHA_PEC, 'pec', 8, 630),
    drop: bakeSprite(WATER_DROP, 'drop', 8, 550),
    layer: makeCanvas(VIDEO.width + 2 * MARGIN, VIDEO.height + 2 * MARGIN),
    patch: makeCanvas(VIDEO.width + 2 * MARGIN, VIDEO.height + 2 * MARGIN),
  };
}

/** A sprite squashed along and across its own axis (sx, sy), for the tail's sweep and fold. */
function drawSquashed(ctx: CanvasRenderingContext2D, s: Sprite, boil: number, p: Pt, rotation: number, scale: number, sx: number, sy: number): void {
  const canvas = s.frames[((boil % s.frames.length) + s.frames.length) % s.frames.length]!;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rotation);
  ctx.scale(scale * sx, scale * sy);
  ctx.drawImage(canvas, -s.frame / 2, -s.frame / 2, s.frame, s.frame);
  ctx.restore();
}

function paintFish(ctx: CanvasRenderingContext2D, cast: FishCast, c: FishPose, boil: number, view: View): void {
  const at = placeOn(c);
  const rot = -c.tilt;
  const k = PER_ART * view.zoom;
  const screen = (a: number, h: number): Pt => toScreen(view, at(a, h));
  drawSquashed(ctx, cast.tail, boil, screen(PEDUNCLE_A, 0), rot + 0.12 * c.sweep, k, 1 - 0.4 * Math.abs(c.sweep), 1 - 0.5 * c.fold);
  drawSprite(ctx, c.mouth > 0.5 ? cast.open : c.biting ? cast.bite : cast.shut, boil, { ...screen(BODY_AT.a, BODY_AT.h), rotation: rot, scale: k });
  drawSprite(ctx, cast.pec, boil, { ...screen(PEC_AT.a, PEC_AT.h), rotation: rot + 0.15 + 0.45 * c.pec, scale: k * 0.98 });
}

/** The fish, turned to face `facing`, sunk under the brown water by `under`, its belly flashing red by `flash`. */
export function drawFish(ctx: CanvasRenderingContext2D, cast: FishCast, c: FishPose, boil: number, view: View): void {
  const { canvas, ctx: layer } = cast.layer;
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, canvas.width, canvas.height);
  layer.translate(MARGIN, MARGIN);
  const mid = toScreen(view, placeOn(c)(400, 0));
  const facing = Math.sign(c.facing || 1) * Math.max(0.1, Math.abs(c.facing));
  layer.translate(mid.x, mid.y);
  layer.scale(facing, 1);
  layer.translate(-mid.x, -mid.y);
  paintFish(layer, cast, c, boil, view);
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.globalCompositeOperation = 'source-atop';
  if (c.flash > 0) {
    const belly = toScreen(view, placeOn(c)(470, -100));
    const r = 300 * view.zoom;
    const g = layer.createRadialGradient(belly.x + MARGIN, belly.y + MARGIN, 0, belly.x + MARGIN, belly.y + MARGIN, r);
    g.addColorStop(0, `rgba(255,92,44,${0.85 * c.flash})`);
    g.addColorStop(0.5, `rgba(240,70,34,${0.5 * c.flash})`);
    g.addColorStop(1, 'rgba(240,70,34,0)');
    layer.fillStyle = g;
    layer.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (c.under > 0) {
    layer.fillStyle = `rgba(58,46,30,${0.5 * c.under * (1 - 0.6 * c.flash)})`;
    layer.fillRect(0, 0, canvas.width, canvas.height);
  }
  layer.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha *= 1 - 0.3 * c.under;
  ctx.drawImage(canvas, -MARGIN, -MARGIN);
  ctx.restore();
}

/** The water round it: rings where it's lifted out (or lies under), and a crown of foam at a splash. */
export function drawWater(ctx: CanvasRenderingContext2D, c: FishPose, t: number, view: View): void {
  const base = toScreen(view, placeOn(c)(420, -170 - c.lifted));
  const splash = c.under > 0.5 ? 0 : splashAt(t);
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(-c.tilt * 0.3);
  const [rx, ry] = [360 * view.zoom, 62 * view.zoom];
  ctx.fillStyle = 'rgba(20,14,8,0.28)';
  ctx.beginPath();
  ctx.ellipse(10 * view.zoom, 8 * view.zoom, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [g, a] of [[1, 0.5], [1.22, 0.32], [1.46, 0.18]] as const) {
    ctx.strokeStyle = `rgba(236,232,212,${a * (0.5 + 0.5 * splash)})`;
    ctx.lineWidth = 3 * view.zoom;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * g * (1 + 0.15 * splash), ry * g * (1 + 0.15 * splash), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (splash > 0.02) {
    // Whitewater churned up along the front of the ring: a soft white wash, then a froth of small lumps on it.
    ctx.save();
    ctx.scale(1, ry / rx);
    const wash = ctx.createRadialGradient(0, 0, rx * 0.78, 0, 0, rx * 1.12);
    wash.addColorStop(0, 'rgba(246,244,232,0)');
    wash.addColorStop(0.45, `rgba(246,244,232,${0.55 * splash})`);
    wash.addColorStop(1, 'rgba(246,244,232,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(-rx * 1.2, -rx * 1.2, rx * 2.4, rx * 2.4);
    ctx.restore();
    for (let i = 0; i < 70; i++) {
      const th = Math.PI * (0.94 + (i / 69) * 1.12) + 0.05 * Math.sin(i * 7.1);
      const out = 0.95 + 0.14 * Math.abs(Math.sin(i * 3.7));
      const r = (4 + 7 * Math.abs(Math.cos(i * 2.9))) * view.zoom * (0.7 + 0.5 * splash);
      const x = Math.cos(th) * rx * out;
      const y = Math.sin(th) * ry * out - (6 + 22 * Math.abs(Math.sin(i * 1.3))) * splash * view.zoom;
      ctx.fillStyle = `rgba(250,248,238,${(0.5 + 0.45 * Math.abs(Math.sin(i * 5.3))) * splash})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawDrops(ctx: CanvasRenderingContext2D, cast: FishCast, t: number, boil: number, view: View): void {
  for (const f of dropsAt(t)) {
    const q = toScreen(view, f);
    drawSprite(ctx, cast.drop, boil, { x: q.x, y: q.y, rotation: f.rot, scale: PER_ART * view.zoom * 0.62 * f.size, alpha: f.alpha });
  }
}

/** Its jaws, from the fish already drawn on its layer (drawFish), laid over the snake's lower lip: they close on it from outside. */
export function drawJawsOver(ctx: CanvasRenderingContext2D, cast: FishCast, c: FishPose, view: View, alpha: number): void {
  if (alpha <= 0) return;
  const { canvas, ctx: patch } = cast.patch;
  patch.setTransform(1, 0, 0, 1, 0, 0);
  patch.globalCompositeOperation = 'source-over';
  patch.clearRect(0, 0, canvas.width, canvas.height);
  patch.drawImage(cast.layer.canvas, 0, 0);
  // Just its jutting lower jaw and the lips, cut along its own outline in front and across the chin behind.
  const at = placeOn(c);
  const jaw = [[724, 4], [724, -66], [688, -66], [672, -34], [684, -4]].map(([a, h]) => toScreen(view, at(a!, h!)));
  patch.globalCompositeOperation = 'destination-in';
  patch.fillStyle = '#000';
  patch.beginPath();
  jaw.forEach((p, i) => (i === 0 ? patch.moveTo(p.x + MARGIN, p.y + MARGIN) : patch.lineTo(p.x + MARGIN, p.y + MARGIN)));
  patch.closePath();
  patch.fill();
  patch.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(canvas, -MARGIN, -MARGIN);
  ctx.restore();
}

/** Where its jaws are: between its lips. */
const bitePoint = (c: FishPose): Pt => {
  const at = placeOn(c);
  const [u, l] = [at(UPPER_LIP.a, UPPER_LIP.h), at(LOWER_LIP.a, LOWER_LIP.h)];
  return { x: (u.x + l.x) / 2, y: (u.y + l.y) / 2 };
};

/** Short ink strokes springing out in front of its jaws, clear of its face, and "CHOMP". */
export function drawChomp(ctx: CanvasRenderingContext2D, t: number, c: FishPose | null, view: View): void {
  if (!c) return;
  const p = toScreen(view, bitePoint(c));
  const k = knockAt(t);
  if (k) {
    ctx.save();
    ctx.globalAlpha = k.alpha;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const th = 2.3 + i * 0.36;
      const [r0, r1] = [(34 + 50 * k.out) * view.zoom, (54 + (100 + (i % 2) * 24) * k.out) * view.zoom];
      ctx.lineWidth = (13 - 8 * k.out) * view.zoom;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(th) * r0, p.y + Math.sin(th) * r0);
      ctx.lineTo(p.x + Math.cos(th) * r1, p.y + Math.sin(th) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  const s = chompAt(t);
  if (s <= 0) return;
  ctx.save();
  ctx.translate(Math.max(250, p.x + 30), Math.min(1120, p.y + 230));
  ctx.rotate(-0.12);
  ctx.scale(s, s);
  drawTextLine(ctx, 'CHOMP', 0, 0, 132, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, c: FishPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !c) return;
  const q = toScreen(view, placeOn(c)(600, 330));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 0, 205 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
