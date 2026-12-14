import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { lerp } from '../short';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { toScreen, type View } from './camera';
import { FROG_BODY, FROG_HEAD, FROG_SAC, HEAD_ROOT, PER_ART, SAC_ART, sacOffset } from './frogArt';
import { FROG_LIMB, LIMB } from './frogLimbs';
import { BALL_A, BALL_RX, type FrogPose, SAC_R } from './story';
import { alarmAt } from './words';

/** Draws the bullfrog, its two vocal sacs and its "!" (story.ts has the poses). */

export interface FrogCast {
  readonly body: Sprite;
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly sac: Sprite;
  readonly thigh: Sprite;
  readonly shank: Sprite;
  readonly foot: Sprite;
  readonly arm: Sprite;
}

export function bakeFrog(): FrogCast {
  return {
    body: bakeSprite(FROG_BODY, 'body', 8, 500),
    calm: bakeSprite(FROG_HEAD, 'calm', 9, 510),
    alarm: bakeSprite(FROG_HEAD, 'alarm', 9, 510),
    sac: bakeSprite(FROG_SAC, 'sac', 12, 515),
    thigh: bakeSprite(FROG_LIMB, 'thigh', 9, 520),
    shank: bakeSprite(FROG_LIMB, 'shank', 9, 530),
    foot: bakeSprite(FROG_LIMB, 'foot', 9, 540),
    arm: bakeSprite(FROG_LIMB, 'arm', 9, 550),
  };
}

/** The ground under frame 1's frog, world units below its axis at its middle. */
const GROUND = 205;
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Its axis place `a` (world units from frame 1's nose), `y` world units down from it, to the world. */
export function placer(c: FrogPose): (a: number, y: number) => Pt {
  const rot = -c.tilt;
  const [cos, sin] = [Math.cos(rot), Math.sin(rot)];
  return (a, y) => ({ x: c.x - a * cos - y * sin, y: c.y - a * sin + y * cos });
}

export function drawFrogShadow(ctx: CanvasRenderingContext2D, c: FrogPose, view: View): void {
  const at = placer(c);
  const ground = at(BALL_A - 40, GROUND);
  const p = toScreen(view, { x: ground.x, y: ground.y + c.air });
  ctx.save();
  ctx.globalAlpha = 0.34 * c.shadow;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 12, p.y + 8, (BALL_RX + 110) * view.zoom, 40 * view.zoom, -c.tilt * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The joint angles of a hind leg, `e` folded (0) to stretched out behind (1): folded in a Z, the thigh runs down and
 * forward along the flank, the shin back down to the heel under the rump, the long foot forward flat on the ground.
 */
function legAngles(e: number, spread: number): { thigh: number; shank: number; foot: number } {
  return {
    thigh: rad(lerp(30, 174, e)) + spread * e * 0.5,
    shank: rad(lerp(146, 180, e)) + spread * e,
    foot: rad(lerp(-2, 182, e)) + spread * e * 1.2,
  };
}

const polar = (p: Pt, ang: number, len: number): Pt => ({ x: p.x + Math.cos(ang) * len, y: p.y + Math.sin(ang) * len });

/** The sacs' thin skin lets the frog's colour through a little. */
const SAC_ALPHA = 0.8;

/** A vocal sac at the mouth's corner: the head's place and turn, the sac's fullness; `far` the one on the far side, shaded, mostly behind the head. */
function drawSacAt(ctx: CanvasRenderingContext2D, cast: FrogCast, head: Pt, turn: number, sac: number, boil: number, view: View, far: boolean): void {
  if (sac < 0.12) return;
  const r = SAC_R * sac * (far ? 0.9 : 1);
  // In the head's own frame (+x forward, +y down); the far one a little forward and up, peeping out under the chin.
  const o = sacOffset(r);
  const [lx, ly] = [o.x + (far ? 10 : 0), o.y - (far ? 6 : 0)];
  const w = { x: head.x + lx * Math.cos(turn) - ly * Math.sin(turn), y: head.y + lx * Math.sin(turn) + ly * Math.cos(turn) };
  const q = toScreen(view, w);
  ctx.save();
  if (far) ctx.filter = 'brightness(0.72)';
  drawSprite(ctx, cast.sac, boil, { x: q.x, y: q.y, rotation: turn, scale: (view.zoom * r) / SAC_ART, alpha: SAC_ALPHA * Math.min(1, (sac - 0.12) / 0.2) });
  ctx.restore();
}

export function drawFrog(ctx: CanvasRenderingContext2D, cast: FrogCast, c: FrogPose, boil: number, view: View): void {
  const at = placer(c);
  const rot = -c.tilt;
  const k = PER_ART * view.zoom;
  const shake = 1 + 0.012 * c.shudder;
  const put = (s: Sprite, w: Pt, rotation: number, scale = 1, flip = 1): void => {
    const q = toScreen(view, w);
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, flip, scale: k * scale });
  };
  /** Limbs keep their lit side up whichever way they point. */
  const limb = (s: Sprite, w: Pt, ang: number, scale: number): void => put(s, w, ang, scale, Math.cos(ang) < 0 ? -1 : 1);

  const hind = (e: number, kick: number, far: boolean): void => {
    const hipA = Math.max(BALL_A + (far ? 150 : 170) + c.hipBack, e > 0 ? lerp(0, c.hipAt, e) : 0);
    const hip = at(hipA, lerp(far ? 10 : 26, far ? -18 : 22, e));
    const q = legAngles(e, far ? 0.18 : -0.2);
    const scale = far ? 0.94 : 1;
    const knee = polar(hip, rot + q.thigh, LIMB.thigh * PER_ART * scale);
    const ankle = polar(knee, rot + q.shank + kick * 0.4, LIMB.shank * PER_ART * scale);
    limb(cast.shank, knee, rot + q.shank + kick * 0.4, scale);
    limb(cast.foot, ankle, rot + q.foot + kick, scale);
    limb(cast.thigh, hip, rot + q.thigh, scale);
  };
  const arm = (swing: number, far: boolean): void => {
    const shoulder = at(BALL_A - (far ? 150 : 135), far ? 70 : 86);
    limb(cast.arm, shoulder, rot + rad(74) + swing, far ? 0.9 : 1);
  };

  const headAt = at(HEAD_ROOT, -6);
  const turn = rot + c.neck;
  // The far legs, in shade behind the body; the far sac between the body and the head.
  ctx.save();
  ctx.filter = 'brightness(0.7)';
  hind(c.legFar, c.kickFar, true);
  arm(c.armFar, true);
  ctx.restore();
  put(cast.body, at(BALL_A, 0), rot, shake);
  drawSacAt(ctx, cast, headAt, turn, c.sac, boil, view, true);
  put(c.alarm ? cast.alarm : cast.calm, headAt, turn);
  hind(c.legNear, c.kickNear, false);
  arm(c.armNear, false);
  drawNearSac(ctx, cast, c, boil, view);
}

/** The near vocal sac, over everything else of the frog. */
function drawNearSac(ctx: CanvasRenderingContext2D, cast: FrogCast, c: FrogPose, boil: number, view: View): void {
  drawSacAt(ctx, cast, placer(c)(HEAD_ROOT, -6), -c.tilt + c.neck, c.sac, boil, view, false);
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, c: FrogPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !c) return;
  const q = toScreen(view, { x: c.x - 420, y: c.y - 250 });
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 280 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
