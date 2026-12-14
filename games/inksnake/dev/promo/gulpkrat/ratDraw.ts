import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import type { UnderJaw } from './winder';
import { toScreen, type View } from './camera';
import { BODY_A, JOINTS, PER_ART, R, RAT_BODY, RAT_LEG, SAND_PUFF } from './ratArt';
import { alarmAnchor, type RatPose, ratPoint, tailHalf, tailSpine, TUFT_FROM } from './ratPose';
import { RAT_K, TAIL_LEN } from './story';
import { alarmAt, sandAt } from './words';

/** Draws the kangaroo rat, its tufted tail, the sand it kicks and its "!" (ratPose.ts has the poses). */

export interface RatCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly hind: Sprite;
  readonly trail: Sprite;
  readonly sand: Sprite;
}

export function bakeRat(): RatCast {
  return {
    calm: bakeSprite(RAT_BODY, 'calm', 7, 600),
    alarm: bakeSprite(RAT_BODY, 'alarm', 7, 600),
    fore: bakeSprite(RAT_LEG, 'fore', 7, 620),
    hind: bakeSprite(RAT_LEG, 'hind', 7, 630),
    trail: bakeSprite(RAT_LEG, 'trail', 7, 635),
    sand: bakeSprite(SAND_PUFF, 'puff', 8, 640),
  };
}

export function drawRatShadow(ctx: CanvasRenderingContext2D, r: RatPose, view: View): void {
  if (r.shadow <= 0) return;
  // On the ground under it: a hop lifts the rat, never its shadow.
  const p = toScreen(view, ratPoint({ ...r, bob: 0 }, 360 * RAT_K, 165 * RAT_K));
  const lift = 1 / (1 + r.bob / 140);
  ctx.save();
  ctx.globalAlpha = 0.34 * r.shadow * lift;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 14 * view.zoom, p.y, 300 * RAT_K * view.zoom * lift, 40 * RAT_K * view.zoom, -r.tilt * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

interface TailPoint extends Pt {
  readonly w: number;
  readonly s: number;
}

function tailEdges(scr: readonly TailPoint[]): { l: Pt[]; r: Pt[] } {
  const l: Pt[] = [];
  const r: Pt[] = [];
  scr.forEach((p, i) => {
    const a = scr[Math.max(0, i - 1)]!;
    const b = scr[Math.min(scr.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
    l.push({ x: p.x + n.x * p.w, y: p.y + n.y * p.w });
    r.push({ x: p.x - n.x * p.w, y: p.y - n.y * p.w });
  });
  return { l, r };
}

const trace = (ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
};

/** Hairs combed along the tuft: dusky brown, then the white tip. */
function drawTuftHairs(ctx: CanvasRenderingContext2D, scr: readonly TailPoint[], zoom: number): void {
  const from = scr.findIndex((p) => p.s / TAIL_LEN >= TUFT_FROM);
  if (from < 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = Math.max(1, from); i < scr.length - 1; i++) {
    const [a, p] = [scr[i - 1]!, scr[i]!];
    const ang = Math.atan2(p.y - a.y, p.x - a.x);
    const u = p.s / TAIL_LEN;
    const white = u > 0.9;
    for (let k = -2; k <= 2; k++) {
      const off = (k / 2.4) * p.w;
      const sx = p.x - Math.sin(ang) * off;
      const sy = p.y + Math.cos(ang) * off;
      const len = (10 + 6 * ((i * 7 + k * 3) % 5) / 5) * zoom * 2.2;
      const flare = ang + (k / 2) * 0.35;
      ctx.strokeStyle = white ? (k % 2 ? '#f6efe0' : '#eadcc0') : k % 2 ? R.tuft : R.deep;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1, 2.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(flare) * len, sy + Math.sin(flare) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The long furred tail: buff at the root, a dark stripe along its top over white below, then the bushy dusky tuft tipped white; inked. */
function drawTail(ctx: CanvasRenderingContext2D, r: RatPose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr: TailPoint[] = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, s: p.s }));
  const side = tailEdges(scr);
  const outline = [...side.l, ...[...side.r].reverse()];
  const tuftAt = scr.findIndex((p) => p.s / TAIL_LEN >= TUFT_FROM);
  const tipAt = scr.findIndex((p) => p.s / TAIL_LEN >= 0.9);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(ctx, outline);
  ctx.closePath();
  ctx.fillStyle = '#f2eadb';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The dark stripe along its upper side, running out into the tuft.
  const stripeEnd = tuftAt < 0 ? scr.length : tuftAt + 2;
  trace(ctx, side.l.slice(0, stripeEnd).map((q, i) => ({ x: (q.x * 2 + scr[i]!.x) / 3, y: (q.y * 2 + scr[i]!.y) / 3 })));
  ctx.strokeStyle = R.stripe;
  ctx.lineWidth = Math.max(2, 9 * view.zoom);
  ctx.stroke();
  // The tuft: dusky, then white at its tip.
  if (tuftAt >= 0) {
    const tuft = [...side.l.slice(tuftAt), ...[...side.r.slice(tuftAt)].reverse()];
    trace(ctx, tuft);
    ctx.closePath();
    ctx.fillStyle = R.tuft;
    ctx.fill();
  }
  if (tipAt >= 0) {
    const tip = [...side.l.slice(tipAt), ...[...side.r.slice(tipAt)].reverse()];
    trace(ctx, tip);
    ctx.closePath();
    ctx.fillStyle = '#f6efe0';
    ctx.fill();
  }
  // At the root, the rump's buff fur over it.
  if (r.tail.inside <= 0) {
    const root = scr[0]!;
    const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, 50 * view.zoom);
    g.addColorStop(0, R.fur);
    g.addColorStop(1, 'rgba(201,157,102,0)');
    ctx.fillStyle = g;
    ctx.fillRect(root.x - 80, root.y - 80, 160, 160);
  }
  ctx.restore();
  trace(ctx, tuftAt < 0 ? outline : [...side.l.slice(0, tuftAt + 1), ...[...side.r.slice(0, tuftAt + 1)].reverse()]);
  if (tuftAt < 0) ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 3 * view.zoom);
  ctx.stroke();
  ctx.restore();
  drawTuftHairs(ctx, scr, view.zoom);
}

// ---------------------------------------------------------------- the rat

export function drawRat(ctx: CanvasRenderingContext2D, cast: RatCast, r: RatPose, t: number, boil: number, view: View, underJaw: UnderJaw = (draw) => draw()): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, ratPoint(r, a, y * PER_ART));
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, scale: k * extra });
  };
  const hindA = (j: { a: number }): number => j.a + r.hindBack;
  // The big hind feet stand on the ground under the snake's chin until the hips go in: not cut off at the jaw's tip.
  const hindClip: UnderJaw = r.trail ? (draw) => draw() : underJaw;
  const hindLeg = r.trail ? cast.trail : cast.hind;
  // The far legs, in shade behind the body.
  const shaded = (draw: () => void): void => {
    ctx.save();
    ctx.filter = 'brightness(0.66)';
    draw();
    ctx.restore();
  };
  hindClip(() => shaded(() => place(hindLeg, hindA(JOINTS.hindFar), JOINTS.hindFar.y, rot + r.hindFar, 0.96)));
  shaded(() => place(cast.fore, JOINTS.foreFar.a, JOINTS.foreFar.y, rot + r.foreFar, 0.95));
  // Its tail grows from the rump, behind the body; slurped, it hangs from the snake's lips.
  if (r.tail.inside <= 0) drawTail(ctx, r, t, view);
  place(r.alarm ? cast.alarm : cast.calm, BODY_A, 0, rot, 1 + 0.025 * r.shudder);
  hindClip(() => place(hindLeg, hindA(JOINTS.hindNear), JOINTS.hindNear.y, rot + r.hindNear));
  place(cast.fore, JOINTS.foreNear.a, JOINTS.foreNear.y, rot + r.foreNear);
}

/** The tail once it's going in at the lips: drawn on its own, after the body has gone. */
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: RatPose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

/** The sand its kicks throw up at the snake's face. */
export function drawSand(ctx: CanvasRenderingContext2D, cast: RatCast, t: number, boil: number, view: View): void {
  for (const f of sandAt(t)) {
    const q = toScreen(view, f);
    drawSprite(ctx, cast.sand, boil, { x: q.x, y: q.y, rotation: f.rot, scale: PER_ART * view.zoom * f.size, alpha: f.alpha });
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
