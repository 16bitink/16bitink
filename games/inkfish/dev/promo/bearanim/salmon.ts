import { LOOP_S, SALMON, wrap, type SalmonState } from '../bearfish/story';
import { parts, SALMON_MID_Y } from './parts';
import { drawAppearTwinkle, drawAura, drawHalo, drawRays, drawRiverSparkle, drawSparkles, gildedSalmon } from './holy';
import { clamp01, smooth } from '../short';

/**
 * The (holy) salmon of the second wish: #174's painted cut-out (bearink/art/cut/salmon.png), sliced into thin strips
 * laid along a bent curve (a mesh-like warp) so its body flops: the bend swings from side to side while it lies on
 * his head, it curls as it slides off. It faces left, belly down; bearfish/story.ts's salmonAt places it.
 */

/** The body's bend at t (radians of turn from tail to nose; + curls the tail and nose up). */
export function salmonBendAt(time: number): number {
  const t = wrap(time);
  if (t < SALMON.appear || t >= SALMON.gone) return 0;
  if (t < SALMON.lands) return 0.35 * Math.sin(2 * Math.PI * 3 * (t - SALMON.appear));
  if (t < SALMON.slide) {
    const since = t - SALMON.lands;
    // a hard flop on landing that settles into a lazy one, 2.5 a second
    return Math.sin(2 * Math.PI * 2.5 * since) * (0.6 + 0.9 * Math.exp(-since * 1.4));
  }
  const u = (t - SALMON.slide) / (SALMON.gone - SALMON.slide);
  return 0.9 * Math.sin(Math.PI * u) + 0.5 * Math.sin(2 * Math.PI * 4 * u);
}

const STRIP = 4;

/** The strips of `img` laid along the bent arc, centred at the origin (the caller places and turns it). */
function strips(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { readonly width: number; readonly height: number }, k: number, bend: number): void {
  const c = Math.abs(bend) < 1e-4 ? 1e-4 / img.width : bend / img.width;
  ctx.save();
  ctx.scale(k, k);
  for (let x = 0; x < img.width; x += STRIP) {
    // the strip's place on the arc (arc length from the middle), and its turn
    const a = x + STRIP / 2 - img.width / 2;
    const th = -c * a;
    ctx.save();
    ctx.translate(Math.sin(c * a) / c, (Math.cos(c * a) - 1) / c);
    ctx.rotate(th);
    ctx.drawImage(img, x, 0, STRIP + 1, img.height, -STRIP / 2, -SALMON_MID_Y, STRIP + 1, img.height);
    ctx.restore();
  }
  ctx.restore();
}

const BUF = 900;
let buffer: HTMLCanvasElement | null = null;

/** The bent salmon drawn into a scratch canvas (BUF square, centred on the salmon), for its aura. */
function bentInBuffer(img: HTMLCanvasElement, s: SalmonState, bend: number): HTMLCanvasElement {
  buffer ??= document.createElement('canvas');
  buffer.width = BUF;
  buffer.height = BUF;
  const b = buffer.getContext('2d');
  if (!b) throw new Error('bearanim: no 2d context');
  b.imageSmoothingQuality = 'high';
  b.translate(BUF / 2, BUF / 2);
  b.rotate(s.rot);
  strips(b, img, s.width / img.width, bend);
  return buffer;
}

/**
 * As it falls, the salmon fades in only below the wish bubble (it comes out of the poof round his head, never through
 * the fading "Holy SALMON" bubble).
 */
const belowBubble = (s: SalmonState, t: number): SalmonState =>
  t >= SALMON.lands ? s : { ...s, alpha: s.alpha * smooth(clamp01((s.y - 560) / 90)) };

/**
 * Draws the salmon centred at s.x, s.y, `s.width` long, turned s.rot, bent by `bend` (both ends curl up for +): the
 * holy salmon (holy.ts), gilded, with its aura, halo, rays and sparkles.
 */
export function drawSalmonBent(ctx: CanvasRenderingContext2D, salmon: SalmonState | null, bend: number, time: number): void {
  if (!salmon) return;
  const t = wrap(time);
  const s = belowBubble(salmon, t);
  if (s.alpha <= 0.01) return;
  drawRays(ctx, s, t);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha *= s.alpha;
  const body = bentInBuffer(gildedSalmon(parts().img.salmon), s, bend);
  drawAura(ctx, body, s.x - BUF / 2, s.y - BUF / 2, s, t);
  ctx.drawImage(body, s.x - BUF / 2, s.y - BUF / 2);
  ctx.restore();
  drawHalo(ctx, s, t, 64);
  drawSparkles(ctx, t);
  drawAppearTwinkle(ctx, s, t);
}

/** The holy salmon's last sparkle on the river, drawn over the water. */
export function drawSalmonSplashSparkle(ctx: CanvasRenderingContext2D, time: number): void {
  drawRiverSparkle(ctx, time);
}

export const SALMON_LOOP_S = LOOP_S;
