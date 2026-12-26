import { bakeSprite, type Pt, type Sprite } from '../sprites';
import { lerp } from '../short';
import { bakeNeck, BODY_A, BODY_ART, CREST_ART, type Face, HEAD_ART, LEG_ART, LEG_DROP, NECK, NECK_RES, PX } from './birdArt';
import { drawColumns } from './slices';
import { FEET_Y, headPose, legTuck, rimAt, seam, SLURP_AT, SNEEZE_AT, snoutAt, tiltAt } from './story';
import { ROOT } from './train';

/** Puts the peacock together at a moment: legs, body, neck, crest and head (world px). */
export interface BirdCast {
  readonly body: Sprite;
  readonly wing: Sprite;
  readonly neck: readonly HTMLCanvasElement[];
  readonly heads: Readonly<Record<Face, Sprite>>;
  readonly crest: Sprite;
  readonly legs: { readonly near: Sprite; readonly far: Sprite };
}
export function bakeBird(): BirdCast {
  const head = (f: Face): Sprite => bakeSprite(HEAD_ART, f, 9, 620);
  return {
    body: bakeSprite(BODY_ART, 'body', 8, 600), wing: bakeSprite(BODY_ART, 'wing', 8, 605), neck: [610, 611, 612].map(bakeNeck), heads: { calm: head('calm'), call: head('call'), smug: head('smug') },
    crest: bakeSprite(CREST_ART, 'crest', 9, 630), legs: { near: bakeSprite(LEG_ART, 'near', 7, 640), far: bakeSprite(LEG_ART, 'far', 7, 640) },
  };
}

/** Whether any of the bird's own body is still outside the snake. */
export const birdOut = (t: number): boolean => rimAt(t) < 560 && (t < SLURP_AT + 0.5 || t > SNEEZE_AT);

/** From the bird's own frame to the world: `a` along it from the breast, `h` up off its axis. It rides on the snake's lips. */
export function birdPoint(t: number, a: number, h: number): Pt {
  const s = snoutAt(t);
  const tilt = tiltAt(t);
  const f = a - rimAt(t);
  return { x: s.x - f * Math.cos(tilt) + h * Math.sin(tilt), y: s.y - f * Math.sin(tilt) - h * Math.cos(tilt) };
}
export const trainRoot = (t: number): Pt => birdPoint(t, ROOT.a, ROOT.h);

function sprite(ctx: CanvasRenderingContext2D, s: Sprite, boil: number, at: Pt, rotation: number, scale = PX, narrow = 1): void {
  const half = s.frame / 2;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(rotation);
  ctx.scale(scale * narrow, scale);
  ctx.drawImage(s.frames[boil % s.frames.length]!, -half, -half, s.frame, s.frame);
  ctx.restore();
}

/** The legs: planted while he stands, trailing out behind as he goes in. */
export function drawLegs(ctx: CanvasRenderingContext2D, cast: BirdCast, t: number, boil: number): void {
  const tuck = legTuck(t);
  const dance = t > 4.7 && t < 5.6 ? Math.sin(2 * Math.PI * 4 * t) : 0;
  for (const [which, a, step] of [['far', 222, -1], ['near', 188, 1]] as const) {
    const hip = birdPoint(t, a, -78);
    const planted = FEET_Y - LEG_DROP * PX - (which === 'far' ? 12 : 0) - Math.max(0, dance * step) * 14;
    const y = lerp(planted, hip.y + 10, tuck);
    sprite(ctx, cast.legs[which], boil, { x: hip.x, y }, tuck * 1.35 + dance * step * 0.08);
  }
}

function neckColumns(t: number, base: Pt, head: Pt, headTurn: number): { u: number; top: Pt; bottom: Pt }[] {
  const dy = base.y - head.y;
  const reach = Math.max(40, Math.hypot(head.x - base.x, dy));
  // A swan's S: back out of the shoulders, then forward into the head.
  const c1 = { x: base.x - 26 - 0.12 * reach, y: base.y - 0.42 * dy - 14 };
  const c2 = { x: head.x - 46 - Math.sin(headTurn) * 20, y: head.y + 0.34 * dy + 20 };
  const n = 90;
  const at = (k: number): Pt => {
    const m = 1 - k;
    return {
      x: m ** 3 * base.x + 3 * m * m * k * c1.x + 3 * m * k * k * c2.x + k ** 3 * head.x,
      y: m ** 3 * base.y + 3 * m * m * k * c1.y + 3 * m * k * k * c2.y + k ** 3 * head.y,
    };
  };
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    const [p, a, b] = [at(k), at(Math.max(0, k - 0.02)), at(Math.min(1, k + 0.02))];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nape = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
    const half = 0.5 * lerp(122, 56, Math.min(1, k * 1.25) ** 0.7);
    return { u: k * (NECK.length - 0.5), top: { x: p.x + nape.x * half, y: p.y + nape.y * half }, bottom: { x: p.x - nape.x * half, y: p.y - nape.y * half } };
  });
}

/** Body, neck and head, the crest behind the skull. */
export function drawBird(ctx: CanvasRenderingContext2D, cast: BirdCast, t: number, boil: number): void {
  const tilt = tiltAt(t);
  sprite(ctx, cast.body, boil, birdPoint(t, BODY_A, 0), tilt);
  const pose = headPose(t);
  const lively = 1 - pose.crest;
  const s = seam(t);
  const bob = { x: 5 * Math.sin(2 * Math.PI * (2 / 3) * s) * lively, y: 4 * Math.sin(2 * Math.PI * (4 / 3) * s + 1) * lively };
  const at = birdPoint(t, pose.a + bob.x, pose.h + bob.y);
  const turn = -pose.turn + tilt;
  const [c, sn] = [Math.cos(turn), Math.sin(turn)];
  const place = (px: number, py: number): Pt => ({ x: at.x + px * c - py * sn, y: at.y + px * sn + py * c });
  const base = birdPoint(t, 168, 40);
  drawColumns(ctx, { canvas: cast.neck[boil % 3]!, res: NECK_RES, v0: 0, v1: NECK.width }, neckColumns(t, base, place(-2, 14), turn), 0.8);
  sprite(ctx, cast.wing, boil, birdPoint(t, BODY_A, 0), tilt);
  sprite(ctx, cast.crest, boil, place(-6, -40), turn - 0.12 - 1.75 * pose.crest, PX * 1.05, 1 - 0.55 * pose.crest);
  sprite(ctx, cast.heads[pose.face], boil, at, turn, PX * 1.08);
}
