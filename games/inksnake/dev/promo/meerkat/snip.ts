import { lerp, ramp } from '../short';
import { drawSprite, type Pt } from '../sprites';
import { drawMeerkat, drawScorpion, headPoint, type MeerkatPlace, shadow } from './actors';
import type { Cast } from './cast';
import { snipPop, vignette } from './fx';
import { GAP, type HeadPose } from './meerkatHead';
import { ALIVE_AT, aliveAt, CUT, dropAt, HAND_AT, leanAt, popAt, snapAt, snippedAt, STINGER_AT, tipFallAt, wrap } from './story';

/**
 * "so the grown-ups bite off the STINGER, and hand it over, still alive, to
 * practise on!": a grown-up sat up on the right, facing the pup, holds the
 * scorpion up by its tail with the stinger's bulb between its jaws (the
 * scorpion facing it, the tail arching up into the open mouth from the
 * front); the jaws snap shut, a snip, and the stinger falls away to the
 * sand (no wound: the tail ends in a clean cap). Then it drops the
 * scorpion in front of the pup, which turns, scuttles, and the pup leans in.
 */
const GROUND = 1440;
const ADULT: MeerkatPlace = { at: { x: 800, y: GROUND }, scale: 2.3, body: 'sit', head: 'bite', mirror: true };
const PUP_X = 250;
/** The open jaws' gap (head art units) and the stinger's bulb (scorpion art units). */
const BULB: Pt = { x: -11, y: -66 };
const S_HELD = 2.4;
const HANG = 0.75;
const HANG_C = Math.cos(HANG);
const HANG_S = Math.sin(HANG);
const S_DOWN = 2.3;
const LAND: Pt = { x: PUP_X + 260, y: GROUND - 15 * S_DOWN };

export function drawSnip(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const push = 1 + 0.05 * ramp(u, CUT.snip, CUT.school);
  ctx.save();
  ctx.translate(540, 1300);
  ctx.scale(push, push);
  ctx.translate(-540, -1300);
  ctx.drawImage(cast.bg.snip, 0, 0);
  const snap = snapAt(t);
  const snipped = snippedAt(t);
  const drop = dropAt(t);
  const head: HeadPose = drop > 0.6 ? 'grin' : snap < 0.5 ? 'bite' : u < STINGER_AT + 0.4 ? 'chomp' : 'shut';
  const adult = { ...ADULT, head, nod: -0.06 * snap + 0.03 * Math.sin(u * 4) };
  const mouth = headPoint({ ...ADULT, nod: adult.nod }, GAP);
  // The held scorpion: bulb in the gap; lowered a little once the stinger is off.
  const lower = ramp(u, STINGER_AT + 0.1, STINGER_AT + 0.35) * 40;
  // Hanging from the jaws by its tail, the body swung down under the bulb, clear of the grown-up's chest.
  const held = { x: mouth.x - (BULB.x * HANG_C - BULB.y * HANG_S) * S_HELD, y: mouth.y - (BULB.x * HANG_S + BULB.y * HANG_C) * S_HELD + lower };
  shadow(ctx, ADULT.at.x + 40, GROUND + 4, 200, 26, 0.4);
  drawMeerkat(ctx, cast, boil, adult, 'body');
  drawMeerkat(ctx, cast, boil, adult, 'head');
  // The pup, crouched and wary, then leaning in to try.
  const lean = leanAt(t);
  shadow(ctx, PUP_X, GROUND + 4, 120, 16, 0.35);
  drawMeerkat(ctx, cast, boil, {
    at: { x: PUP_X + 50 * lean, y: GROUND }, scale: 1.3, body: lean > 0.3 ? 'four' : 'crouch', head: drop < 0.9 ? 'wide' : 'shut', headK: 1.5, nod: 0.25 * lean, pup: true,
  });
  const pose = snipped ? (u > ALIVE_AT && Math.sin(u * 16) > 0.3 ? 'alarmSnipped' : 'snipped') : 'side';
  if (drop <= 0) {
    drawScorpion(ctx, cast, boil, { at: held, scale: S_HELD, pose, rotation: HANG + 0.04 * Math.sin(u * 9) });
    if (snap < 0.5) drawMeerkat(ctx, cast, boil, { ...adult, head: 'biteTop' }, 'head');
  } else {
    // Handed over: an arc down to the sand in front of the pup; on "still alive" it turns to face the pup and scuttles.
    const x = lerp(held.x, LAND.x, drop);
    const y = lerp(held.y, LAND.y, drop) - Math.sin(drop * Math.PI) * 90;
    const alive = aliveAt(t);
    const scuttle = alive * 30 * Math.sin((u - ALIVE_AT) * 5);
    if (drop >= 1) shadow(ctx, x + scuttle, GROUND + 2, 90, 12, 0.35);
    drawScorpion(ctx, cast, boil, { at: { x: x + scuttle, y }, scale: lerp(S_HELD, S_DOWN, drop), pose, mirror: alive > 0.4, rotation: (1 - drop) * HANG });
  }
  // The stinger falling away from the jaws to the sand, and lying there.
  if (snipped && u < HAND_AT + 2) {
    const k = tipFallAt(t);
    const at = { x: mouth.x + 30 * k, y: lerp(mouth.y, GROUND - 6, k * k) };
    drawSprite(ctx, cast.scorpion.tip, boil, { x: at.x, y: at.y, scale: S_HELD, rotation: -0.24 + k * 3.4 });
  }
  snipPop(ctx, mouth.x, mouth.y, popAt(t), 110);
  ctx.restore();
  vignette(ctx, 540, 1250, 0.4);
}
