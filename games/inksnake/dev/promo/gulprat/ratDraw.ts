import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { toScreen, type View } from './camera';
import { RAT_K } from './story';
import { BODY_A, FUR, JOINTS, PER_ART, RAT_BODY, RAT_LEG, RAT_TUFT } from './ratArt';
import { alarmAnchor, type RatPose, ratPoint, tailHalf, tailSpine } from './ratPose';
import { alarmAt, tuftsAt } from './words';

/** Draws the rat, its tail, the fur it loses and its "!" (ratPose.ts has the poses). */

export interface RatCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly hind: Sprite;
  readonly tuft: Sprite;
}

export function bakeRat(): RatCast {
  return {
    calm: bakeSprite(RAT_BODY, 'calm', 7, 600),
    alarm: bakeSprite(RAT_BODY, 'alarm', 7, 600),
    fore: bakeSprite(RAT_LEG, 'fore', 7, 620),
    hind: bakeSprite(RAT_LEG, 'hind', 7, 630),
    tuft: bakeSprite(RAT_TUFT, 'tuft', 8, 640),
  };
}

export function drawRatShadow(ctx: CanvasRenderingContext2D, r: RatPose, view: View): void {
  if (r.shadow <= 0) return;
  const p = toScreen(view, ratPoint(r, 360 * RAT_K, 150 * RAT_K));
  ctx.save();
  ctx.globalAlpha = 0.3 * r.shadow;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 14 * view.zoom, p.y, 330 * RAT_K * view.zoom, 50 * RAT_K * view.zoom, -r.tilt * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

/** The long, scaly, pinkish tail: a tapering ribbon, darker on top, ringed with fine scales, inked. */
function drawTail(ctx: CanvasRenderingContext2D, r: RatPose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, s: p.s }));
  const normal = (i: number): Pt => {
    const a = scr[Math.max(0, i - 1)]!;
    const b = scr[Math.min(scr.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  };
  const side = scr.map((p, i) => {
    const n = normal(i);
    return { l: { x: p.x + n.x * p.w, y: p.y + n.y * p.w }, r: { x: p.x - n.x * p.w, y: p.y - n.y * p.w } };
  });
  const outline = [...side.map((q) => q.l), ...[...side].reverse().map((q) => q.r)];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const trace = (pts: readonly Pt[]): void => {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  trace(outline);
  ctx.closePath();
  ctx.fillStyle = '#c99389';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The darker upper side, the light running along the lower.
  trace(side.map((q, i) => ({ x: (q.l.x * 2 + scr[i]!.x) / 3, y: (q.l.y * 2 + scr[i]!.y) / 3 })));
  ctx.strokeStyle = 'rgba(120,78,74,0.55)';
  ctx.lineWidth = Math.max(2, 9 * view.zoom);
  ctx.stroke();
  trace(side.map((q, i) => ({ x: (q.r.x + scr[i]!.x) / 2, y: (q.r.y + scr[i]!.y) / 2 })));
  ctx.strokeStyle = 'rgba(246,214,204,0.6)';
  ctx.lineWidth = Math.max(1, 4 * view.zoom);
  ctx.stroke();
  // Rings of fine scales.
  ctx.strokeStyle = 'rgba(92,56,54,0.55)';
  ctx.lineWidth = Math.max(0.8, 1.6 * view.zoom);
  for (let i = 1; i < side.length - 1; i += 2) {
    const q = side[i]!;
    const c = scr[i]!;
    ctx.beginPath();
    ctx.moveTo(q.l.x, q.l.y);
    ctx.quadraticCurveTo(c.x + (c.x - scr[i - 1]!.x) * 0.6, c.y + (c.y - scr[i - 1]!.y) * 0.6, q.r.x, q.r.y);
    ctx.stroke();
  }
  // At the root, the rump's fur over it.
  if (r.tail.inside <= 0) {
    const root = scr[0]!;
    const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, 60 * view.zoom);
    g.addColorStop(0, FUR.deep);
    g.addColorStop(1, 'rgba(59,52,45,0)');
    ctx.fillStyle = g;
    ctx.fillRect(root.x - 80, root.y - 80, 160, 160);
  }
  ctx.restore();
  trace(outline);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 3.2 * view.zoom);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the rat

export function drawRat(ctx: CanvasRenderingContext2D, cast: RatCast, r: RatPose, t: number, boil: number, view: View): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, ratPoint(r, a, y * PER_ART));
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
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: RatPose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

export function drawTufts(ctx: CanvasRenderingContext2D, cast: RatCast, t: number, boil: number, view: View): void {
  for (const f of tuftsAt(t)) {
    const q = toScreen(view, f);
    drawSprite(ctx, cast.tuft, boil, { x: q.x, y: q.y, rotation: f.rot, scale: PER_ART * view.zoom * f.size, alpha: f.alpha });
  }
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, r: RatPose | null, view: View): void {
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
