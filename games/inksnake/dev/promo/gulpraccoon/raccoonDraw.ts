import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { toScreen, type View } from './camera';
import { RAC_K, TAIL_LEN } from './story';
import { BODY_A, JOINTS, PER_ART, R, RAC_BODY, RAC_LEG, RAC_TUFT } from './raccoonArt';
import { alarmAnchor, raccoonPoint, type RaccoonPose, tailHalf, tailSpine } from './raccoonPose';
import { alarmAt, tuftsAt } from './words';

/** Draws the raccoon, its ringed tail, the fur it loses and its "!" (raccoonPose.ts has the poses). */

export interface RaccoonCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly hind: Sprite;
  readonly tuft: Sprite;
}

export function bakeRaccoon(): RaccoonCast {
  return {
    calm: bakeSprite(RAC_BODY, 'calm', 7, 600),
    alarm: bakeSprite(RAC_BODY, 'alarm', 7, 600),
    fore: bakeSprite(RAC_LEG, 'fore', 7, 620),
    hind: bakeSprite(RAC_LEG, 'hind', 7, 630),
    tuft: bakeSprite(RAC_TUFT, 'tuft', 8, 640),
  };
}

export function drawRaccoonShadow(ctx: CanvasRenderingContext2D, r: RaccoonPose, view: View): void {
  if (r.shadow <= 0) return;
  const p = toScreen(view, raccoonPoint(r, 360 * RAC_K, 185 * RAC_K));
  ctx.save();
  ctx.globalAlpha = 0.3 * r.shadow;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 14 * view.zoom, p.y, 340 * RAC_K * view.zoom, 50 * RAC_K * view.zoom, -r.tilt * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

/** The ringed tail's colours: pale grey-buff rings between black ones, and the black tip. */
const RING_PALE = '#c4bdaf';
const RING_PALE_LIT = '#e2ddd2';
const RING_DARK = '#221e1c';
const RING_GREY = '#7d776f';
/** Where the black rings lie along the tail (shares of its length), the tip black from TIP_FROM. */
const RINGS = [0.1, 0.26, 0.42, 0.58, 0.73] as const;
const RING_W = 0.085;
const TIP_FROM = 0.87;
const darkAt = (u: number): number => {
  if (u >= TIP_FROM) return 1;
  for (const r of RINGS) if (u >= r && u < r + RING_W) return 1;
  return 0;
};
/** A steady pseudo-random 0 .. 1 for a place on the tail, so its hairs ride with it. */
const hash = (x: number): number => {
  const v = Math.sin(x * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

interface TailPoint extends Pt {
  readonly w: number;
  readonly u: number;
}

/** The bushy ringed tail: a full furred tube, pale and black rings, lit along the top, a furry inked edge. */
function drawTail(ctx: CanvasRenderingContext2D, r: RaccoonPose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr: TailPoint[] = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, u: p.s / TAIL_LEN }));
  const normal = (i: number): Pt => {
    const a = scr[Math.max(0, i - 1)]!;
    const b = scr[Math.min(scr.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  };
  const ns = scr.map((_, i) => normal(i));
  const edge = (i: number, side: 1 | -1, k = 1): Pt => ({ x: scr[i]!.x + ns[i]!.x * scr[i]!.w * k * side, y: scr[i]!.y + ns[i]!.y * scr[i]!.w * k * side });
  // The tip closes round: a last point straight on past the end.
  const last = scr[scr.length - 1]!;
  const prev = scr[scr.length - 2]!;
  const dl = Math.hypot(last.x - prev.x, last.y - prev.y) || 1;
  const cap = { x: last.x + ((last.x - prev.x) / dl) * last.w * 0.9, y: last.y + ((last.y - prev.y) / dl) * last.w * 0.9 };
  const outline = [...scr.map((_, i) => edge(i, 1)), cap, ...[...scr.keys()].reverse().map((i) => edge(i, -1))];
  const trace = (pts: readonly Pt[]): void => {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(outline);
  ctx.closePath();
  ctx.fillStyle = RING_PALE;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The black rings and tip, each a band across the tube with soft furry edges.
  for (let i = 0; i < scr.length - 1; i++) {
    if (!darkAt(scr[i]!.u) && !darkAt(scr[i + 1]!.u)) continue;
    const j = Math.min(scr.length - 1, i + 1);
    const band = [edge(i, 1, 1.3), edge(j, 1, 1.3), ...(j === scr.length - 1 ? [cap] : []), edge(j, -1, 1.3), edge(i, -1, 1.3)];
    trace(band);
    ctx.closePath();
    ctx.fillStyle = RING_DARK;
    ctx.fill();
  }
  // Light along the top of the tube, shade along its underside.
  trace(scr.map((_, i) => edge(i, 1, 0.45)));
  ctx.strokeStyle = 'rgba(244,240,232,0.28)';
  ctx.lineWidth = Math.max(2, 14 * view.zoom);
  ctx.stroke();
  trace(scr.map((_, i) => edge(i, -1, 0.7)));
  ctx.strokeStyle = 'rgba(30,26,24,0.3)';
  ctx.lineWidth = Math.max(2, 16 * view.zoom);
  ctx.stroke();
  // Hairs lying along it, grizzled in the pale rings, glossy in the dark.
  ctx.lineWidth = Math.max(0.8, 2.2 * view.zoom);
  for (let i = 1; i < scr.length - 1; i++) {
    const p = scr[i]!;
    const back = scr[i - 1]!;
    for (let k = 0; k < 5; k++) {
      const h = hash(spine[i]!.s * 0.37 + k * 13.1);
      const off = (h * 2 - 1) * 0.85;
      const q = { x: p.x + ns[i]!.x * p.w * off, y: p.y + ns[i]!.y * p.w * off };
      const dark = darkAt(p.u) > 0;
      ctx.strokeStyle = dark ? (h > 0.7 ? 'rgba(110,104,98,0.6)' : 'rgba(10,8,8,0.6)') : h > 0.66 ? RING_PALE_LIT : h > 0.33 ? RING_GREY : 'rgba(60,54,50,0.55)';
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + (back.x - p.x) * 1.6 + ns[i]!.x * p.w * 0.12 * off, q.y + (back.y - p.y) * 1.6 + ns[i]!.y * p.w * 0.12 * off);
      ctx.stroke();
    }
  }
  // At the root, the rump's fur over it.
  if (r.tail.inside <= 0) {
    const root = scr[0]!;
    const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, 70 * view.zoom);
    g.addColorStop(0, R.deep);
    g.addColorStop(1, 'rgba(62,58,54,0)');
    ctx.fillStyle = g;
    ctx.fillRect(root.x - 90, root.y - 90, 180, 180);
  }
  ctx.restore();
  // The furry edge: the ink outline, then hair tips flicking out past it.
  trace(outline);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 3 * view.zoom);
  ctx.stroke();
  for (let i = 1; i < scr.length - 1; i++) {
    for (const side of [1, -1] as const) {
      const h = hash(spine[i]!.s * 0.71 + side * 5.3);
      if (h < 0.35) continue;
      const e = edge(i, side);
      const len = (6 + 10 * h) * view.zoom;
      const back = scr[i - 1]!;
      const dx = back.x - scr[i]!.x;
      const dy = back.y - scr[i]!.y;
      const dd = Math.hypot(dx, dy) || 1;
      ctx.strokeStyle = darkAt(scr[i]!.u) ? RING_DARK : h > 0.7 ? RING_PALE : INK;
      ctx.lineWidth = Math.max(0.8, 2 * view.zoom);
      ctx.beginPath();
      ctx.moveTo(e.x - ns[i]!.x * side * 3 * view.zoom, e.y - ns[i]!.y * side * 3 * view.zoom);
      ctx.lineTo(e.x + ns[i]!.x * side * len * 0.6 + (dx / dd) * len, e.y + ns[i]!.y * side * len * 0.6 + (dy / dd) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the raccoon

export function drawRaccoon(ctx: CanvasRenderingContext2D, cast: RaccoonCast, r: RaccoonPose, t: number, boil: number, view: View): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, raccoonPoint(r, a, y * PER_ART));
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, scale: k * extra });
  };
  const hindA = (j: { a: number }): number => j.a + r.hindBack;
  // The far legs, in shade behind the body.
  ctx.save();
  ctx.filter = 'brightness(0.68)';
  place(cast.hind, hindA(JOINTS.hindFar), JOINTS.hindFar.y, rot + r.hindFar, 0.95);
  place(cast.fore, JOINTS.foreFar.a, JOINTS.foreFar.y, rot + r.foreFar, 0.95);
  ctx.restore();
  // Its tail grows from under the rump, behind the body; slurped, it hangs from the snake's lips.
  if (r.tail.inside <= 0) drawTail(ctx, r, t, view);
  place(r.alarm ? cast.alarm : cast.calm, BODY_A, 0, rot, 1 + 0.025 * r.shudder);
  place(cast.hind, hindA(JOINTS.hindNear), JOINTS.hindNear.y, rot + r.hindNear);
  place(cast.fore, JOINTS.foreNear.a, JOINTS.foreNear.y, rot + r.foreNear);
}

/** The tail once it's going in at the lips: drawn on its own, after the body has gone. */
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: RaccoonPose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

export function drawTufts(ctx: CanvasRenderingContext2D, cast: RaccoonCast, t: number, boil: number, view: View): void {
  for (const f of tuftsAt(t)) {
    const q = toScreen(view, f);
    drawSprite(ctx, cast.tuft, boil, { x: q.x, y: q.y, rotation: f.rot, scale: PER_ART * view.zoom * f.size, alpha: f.alpha });
  }
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, r: RaccoonPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !r) return;
  const q = toScreen(view, alarmAnchor(r));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 280 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
