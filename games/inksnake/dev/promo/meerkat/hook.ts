import { drawSprite, type Pt } from '../sprites';
import { drawMeerkat, headPoint, type MeerkatPlace, screenAngle, shadow } from './actors';
import type { Cast } from './cast';
import { vignette } from './fx';
import { RIGS } from './meerkatBody';
import { GAP } from './meerkatHead';
import { hookPose } from './story';

/**
 * A meerkat sat up with a scorpion: frame 1, and the catch in the hunt and
 * the flip. One pincer is between its jaws (in the gap of the open mouth,
 * the upper head and teeth drawn over it), the scorpion's body runs out
 * past the jaw tips, down past the raised forepaws, and its tail arches up
 * with the stinger raised.
 */

/** The pincer's hand, scorpion art units: what sits in the gap. */
const HAND: Pt = { x: 59, y: 1 };
/** How far below the jaw line the scorpion's body hangs (radians). */
const DROOP = 0.5;

export interface Holding {
  readonly place: MeerkatPlace;
  readonly scorpionScale: number;
  readonly pose: 'side' | 'snipped';
  /** The scorpion's struggle (−1 .. 1). */
  readonly wiggle: number;
}

/** Where the scorpion goes and how it turns for a meerkat holding it by the pincer. */
export function heldScorpion(h: Holding): { readonly at: Pt; readonly rotation: number; readonly flip: number } {
  const p = h.place;
  const mouth = headPoint(p, GAP);
  const head = screenAngle(p, RIGS[p.body].neck.tilt + (p.nod ?? 0));
  const flip = p.mirror ? 1 : -1;
  const out = head + (p.mirror ? -DROOP : DROOP) + 0.05 * h.wiggle;
  // The scorpion's front points back at the mouth; upside down for a right-facing meerkat so its back stays up.
  const rotation = out + Math.PI;
  const s = h.scorpionScale;
  const hx = HAND.x * s;
  const hy = HAND.y * s * flip;
  const at = { x: mouth.x - (hx * Math.cos(rotation) - hy * Math.sin(rotation)), y: mouth.y - (hx * Math.sin(rotation) + hy * Math.cos(rotation)) };
  return { at, rotation, flip };
}

export function drawHolding(ctx: CanvasRenderingContext2D, cast: Cast, boil: number, h: Holding): void {
  const p = { ...h.place, head: 'bite' as const };
  drawMeerkat(ctx, cast, boil, p, 'body');
  drawMeerkat(ctx, cast, boil, p, 'head');
  const s = heldScorpion(h);
  drawSprite(ctx, cast.scorpion[h.pose], boil, { x: s.at.x, y: s.at.y, scale: h.scorpionScale, rotation: s.rotation, flip: s.flip });
  drawMeerkat(ctx, cast, boil, { ...p, head: 'biteTop' }, 'head');
}

const FOCUS: Pt = { x: 560, y: 1200 };
export const HOOK_MEERKAT: MeerkatPlace = { at: { x: 360, y: 1650 }, scale: 3.45, body: 'sit', head: 'bite' };
export const HOOK_SCORPION_SCALE = 4.1;

/** Where the hook's scorpion sits on screen (the loop's last shot opens frame 1 from here). */
export const hookScorpionAt = (): Pt => heldScorpion({ place: HOOK_MEERKAT, scorpionScale: HOOK_SCORPION_SCALE, pose: 'side', wiggle: 0 }).at;

export function drawHook(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const h = hookPose(t);
  ctx.save();
  ctx.translate(FOCUS.x, FOCUS.y);
  ctx.scale(h.zoom, h.zoom);
  ctx.translate(-FOCUS.x, -FOCUS.y);
  ctx.drawImage(cast.bg.hook, -50, -50);
  shadow(ctx, HOOK_MEERKAT.at.x - 60, HOOK_MEERKAT.at.y + 6, 380, 60, 0.4);
  drawHolding(ctx, cast, boil, { place: { ...HOOK_MEERKAT, nod: h.tug }, scorpionScale: HOOK_SCORPION_SCALE, pose: 'side', wiggle: h.wiggle });
  ctx.restore();
  vignette(ctx, 540, 1150, 0.45);
}
