import { lerp, ramp } from '../short';
import { drawSprite, type Pt } from '../sprites';
import { drawMeerkat, drawScorpion, type MeerkatPlace, shadow } from './actors';
import type { Cast } from './cast';
import { burrow, dustPuff, vignette, wash } from './fx';
import type { HeadPose } from './meerkatHead';
import { drawHolding, heldScorpion } from './hook';
import { alarmAt, ALL_AT, CUT, flipAt, HAKUNA_AT, headUpAt, LATER_AT, pushAt, wrap } from './story';

// ---------------------------------------------------------------- the fresh scorpion

const F_GROUND = 1460;
const YOUNG: MeerkatPlace = { at: { x: 400, y: F_GROUND }, scale: 2.2, body: 'sit', head: 'bite', headK: 1.08 };
const F_SCALE = 2.6;
const F_START: Pt = { x: 880, y: F_GROUND - 15 * F_SCALE };

/** "ALL handled a fresh scorpion later!": a young meerkat flips a fresh scorpion (stinger on) into the air and catches it by the pincer. */
export function drawFresh(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const k = flipAt(t);
  ctx.drawImage(cast.bg.fresh, 0, 0);
  const caught = heldScorpion({ place: YOUNG, scorpionScale: F_SCALE, pose: 'side', wiggle: 0 });
  if (k >= 1) {
    shadow(ctx, YOUNG.at.x - 20, F_GROUND + 6, 230, 28, 0.4);
    drawHolding(ctx, cast, boil, { place: { ...YOUNG, nod: -0.05 * Math.abs(Math.sin((u - LATER_AT) * 7)) }, scorpionScale: F_SCALE, pose: 'side', wiggle: Math.sin(u * 9) });
    dustPuff(ctx, YOUNG.at.x + 60, F_GROUND, ramp(u, ALL_AT + 0.6, ALL_AT + 1.2), 120);
  } else {
    // On all fours, the head flicking up to toss it; sat up and open-mouthed to catch it on the way down.
    const up = k < 0.45;
    shadow(ctx, YOUNG.at.x + (up ? 60 : -20), F_GROUND + 6, 220, 26, 0.4);
    drawMeerkat(ctx, cast, boil, up
      ? { at: { x: YOUNG.at.x + 40, y: F_GROUND }, scale: 2, body: 'four', head: k > 0 ? 'chomp' : 'shut', headK: 1.08, nod: -0.5 * ramp(k, 0, 0.15) }
      : { ...YOUNG, head: 'bite', nod: -0.25 });
    // High over the sand, then down in front of the face (never over the head) into the open jaws.
    const arc = Math.sin(k * Math.PI) * 520 * (1 - k ** 4);
    const at = { x: lerp(F_START.x, caught.at.x, k ** 3), y: lerp(F_START.y, caught.at.y, k) - arc };
    if (k <= 0) shadow(ctx, F_START.x, F_GROUND + 2, 100, 14, 0.35);
    drawSprite(ctx, cast.scorpion[k > 0.3 && k < 0.7 ? 'alarm' : 'side'], boil, {
      x: at.x, y: at.y, scale: F_SCALE, rotation: lerp(0, caught.rotation + Math.PI * 2, k), flip: k < 0.5 ? 1 : caught.flip,
    });
  }
  wash(ctx, '#ffb060', 0.18, 'soft-light');
  vignette(ctx, 540, 1250, 0.38);
}

// ---------------------------------------------------------------- hakuna matata

const H_SCALE = 3.4;
export const HAKUNA_SCORPION: Pt = { x: 540, y: 1300 };
/**
 * The burrows round the scorpion, each meerkat its own: where the mouth is,
 * its size, which way it faces, how far up it comes (a tiptoe stretch, or
 * only half out, mid-pop), its lean and head angle, and its face.
 */
interface Popper {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly mirror: boolean;
  readonly reach: number;
  readonly lean: number;
  readonly nod: number;
  readonly head: HeadPose;
}
const HOLES: readonly Popper[] = [
  // Leaning right out over its hole towards the scorpion.
  { x: 210, y: 1110, s: 0.9, mirror: false, reach: 0.85, lean: 0.32, nod: 0.38, head: 'grin' },
  // On tiptoe, stretched tall, peering down its nose.
  { x: 880, y: 1090, s: 1.05, mirror: true, reach: 1.18, lean: -0.04, nod: 0.12, head: 'shut' },
  // Big and close, only half out: mid-pop, eyes wide.
  { x: 150, y: 1560, s: 1.45, mirror: false, reach: 0.5, lean: 0.12, nod: -0.12, head: 'wide' },
  // Looking down at it, head cocked.
  { x: 950, y: 1530, s: 1.2, mirror: true, reach: 0.8, lean: 0.14, nod: 0.5, head: 'grin' },
  // Small, far, a sentry's straight stare.
  { x: 560, y: 960, s: 0.68, mirror: false, reach: 1, lean: 0, nod: -0.05, head: 'shut' },
];

/** "Hakuna matata? Not for the scorpion, because": at ease in the sun, then meerkat heads pop up from the burrows all round it, and it rears in alarm. */
export function drawHakuna(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const u = wrap(t);
  const push = 1 + 0.22 * pushAt(t);
  ctx.save();
  ctx.translate(HAKUNA_SCORPION.x, HAKUNA_SCORPION.y);
  ctx.scale(push, push);
  ctx.translate(-HAKUNA_SCORPION.x, -HAKUNA_SCORPION.y);
  ctx.drawImage(cast.bg.hakuna, 0, 0);
  // The far burrows first, the scorpion, then the near ones.
  const order = [4, 0, 1, -1, 2, 3];
  for (const n of order) {
    if (n < 0) {
      const alarm = alarmAt(t);
      const sway = alarm ? 0.03 * Math.sin(u * 30) : 0.03 * Math.sin((u - HAKUNA_AT) * 2.5);
      shadow(ctx, HAKUNA_SCORPION.x, HAKUNA_SCORPION.y + 15 * H_SCALE + 4, 170, 22, 0.4);
      drawScorpion(ctx, cast, boil, { at: HAKUNA_SCORPION, scale: H_SCALE, pose: alarm ? 'alarm' : 'side', mirror: alarm && Math.sin(u * 5) > 0, rotation: sway });
      continue;
    }
    const h = HOLES[n]!;
    burrow(ctx, h.x, h.y, 150 * h.s);
    const up = headUpAt(t, n);
    if (up <= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1080, h.y + 4);
    ctx.clip();
    const rise = 300 * h.s * up * h.reach;
    const bob = 0.05 * Math.sin(u * 4 + n * 1.7) * up;
    drawMeerkat(ctx, cast, boil, {
      at: { x: h.x - (h.mirror ? -14 : 14) * h.s, y: h.y + 330 * h.s - rise }, scale: h.s * 1.25, body: 'stand', head: h.head, mirror: h.mirror,
      nod: h.nod + bob, roll: (h.mirror ? -h.lean : h.lean) * up,
    });
    ctx.restore();
  }
  ctx.restore();
  wash(ctx, '#3a2050', 0.12 * ramp(u, CUT.hakuna + 1, CUT.hakuna + 1.5), 'multiply');
  vignette(ctx, 540, 1250, 0.4);
}
