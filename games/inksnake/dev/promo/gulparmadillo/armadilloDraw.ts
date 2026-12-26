import { INK } from '../../../src/art/palette';
import { ramp } from '../short';
import { bakeSprite, drawSprite, type Sprite } from '../sprites';
import { ARMADILLO_BODY, ARMADILLO_EAR, ARMADILLO_LEG, ARMADILLO_TAIL, type Face } from './armadilloArt';
import { BODY_A, PER_ART } from './armadilloShell';
import { armTop, EAR_A, TAIL_A } from './meal';
import { type MealPose, mealPoint } from './pose';
import { GROUND_Y } from './story';

/** Bakes the armadillo and poses its parts (pose.ts says how it stands). */
export interface ArmadilloCast {
  readonly body: Readonly<Record<Face, Sprite>>;
  readonly ear: Readonly<Record<'near' | 'far', Sprite>>;
  readonly fore: Sprite;
  readonly hind: Sprite;
  readonly tail: Sprite;
}

export function bakeArmadillo(): ArmadilloCast {
  const { res } = ARMADILLO_BODY;
  return {
    body: { grumpy: bakeSprite(ARMADILLO_BODY, 'grumpy', res, 700), alarm: bakeSprite(ARMADILLO_BODY, 'alarm', res, 700) },
    ear: { near: bakeSprite(ARMADILLO_EAR, 'near', res, 710), far: bakeSprite(ARMADILLO_EAR, 'far', res, 712) },
    fore: bakeSprite(ARMADILLO_LEG, 'fore', res, 720),
    hind: bakeSprite(ARMADILLO_LEG, 'hind', res, 724),
    tail: bakeSprite(ARMADILLO_TAIL, 'tail', res, 730),
  };
}

/** The joints: along the axis, and down from it (px). */
const JOINTS = { foreNear: 268, foreFar: 306, hindNear: 560, hindFar: 522, legY: 68 } as const;

export function drawArmadillo(ctx: CanvasRenderingContext2D, cast: ArmadilloCast, m: MealPose, boil: number): void {
  const place = placer(ctx, m, boil);
  place(cast.tail, TAIL_A, 0, m.tail);
  place(cast.ear.far, EAR_A - 16, armTop(EAR_A) - 12, m.ear + 0.2);
  place(cast.body[m.face], BODY_A, 0, 0);
  place(cast.ear.near, EAR_A, armTop(EAR_A) - 22, m.ear - 0.12);
}

type Place = (s: Sprite, a: number, h: number, rot: number) => void;
function placer(ctx: CanvasRenderingContext2D, m: MealPose, boil: number): Place {
  const turn = Math.atan2(m.fwd.y, m.fwd.x);
  return (s, a, h, rot) => {
    const p = mealPoint(m, a, h);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(turn);
    ctx.scale(1, m.tall);
    drawSprite(ctx, s, boil, { x: 0, y: 0, rotation: rot, scale: PER_ART });
    ctx.restore();
  };
}

/** Swept flat back under the belly, and how far ahead of the lips the joint is kept. */
const SWEPT = 1.45;
const AHEAD = 46;
/** Pushed this far back, a leg can't go further: it goes in trailing, after the belly. */
const LAST = 600;

/** A leg's joint and turn with the lips at `rim`: they push it back along the belly, folding it. */
export function pushedLeg(joint: number, rot: number, rim: number): { readonly a: number; readonly rot: number } {
  const a = Math.max(joint, Math.min(LAST, rim + AHEAD));
  return { a, rot: rot + (SWEPT - rot) * ramp(rim + AHEAD, joint, joint + 110) };
}

/** The legs, behind the body. Near the end, swept back, they go in between the lips (`clip`). */
export function drawLegs(ctx: CanvasRenderingContext2D, cast: ArmadilloCast, m: MealPose, boil: number, rim: number, clip: () => void): void {
  const put = placer(ctx, m, boil);
  const place = (s: Sprite, joint: number, rot: number): void => {
    const leg = pushedLeg(joint, rot, rim);
    put(s, leg.a, -JOINTS.legY, leg.rot);
  };
  ctx.save();
  if (rim + AHEAD > LAST) clip();
  ctx.save();
  ctx.filter = 'brightness(0.62)';
  place(cast.hind, JOINTS.hindFar, m.hind * 0.8);
  place(cast.fore, JOINTS.foreFar, m.fore * 0.8 + 0.08);
  ctx.restore();
  place(cast.hind, JOINTS.hindNear, m.hind);
  place(cast.fore, JOINTS.foreNear, m.fore);
  ctx.restore();
}

/** Its shadow on the ground, fainter and smaller the higher it flies. */
export function drawArmadilloShadow(ctx: CanvasRenderingContext2D, m: MealPose): void {
  if (m.height === null) return;
  const k = Math.max(0, 1 - m.height / 900);
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.5 * k;
  ctx.filter = 'blur(12px)';
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(mealPoint(m, 400, 0).x, GROUND_Y + 6, 300 * (0.5 + 0.5 * k), 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
