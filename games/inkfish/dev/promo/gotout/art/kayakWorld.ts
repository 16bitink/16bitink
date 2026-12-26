import { ramp, VIDEO, window01 } from '../../short';
import { drawAlarm, drawChurn, drawCough, drawJet, drawPouring, drawSplashRing, drawSpray } from '../../kayak/effects';
import { drawCutaway, THROAT, THROAT_R } from '../../kayak/gag';
import { ADRIAN, DELL, drawPaddler, HEAD_SIZE, headOf } from '../../kayak/people';
import { drawBehind, drawWaterFront, makeBackdrop, type Backdrop } from '../../kayak/scene';
import { adrianAt, BURST_S, dadAt, LAND, LAND_AT, onWhale, SHUT_S, SPAT_AT, toScreen, type View, WIDE_S, whaleAt } from '../../kayak/story';
import { drawWhaleBack, drawWhaleFront } from '../../kayak/whale';
import { W } from '../contract';

/**
 * The Strait of Magellan from the "this whale swallowed a kayaker" short
 * (dev/promo/kayak), shown wide: the short's 1080 px wide picture scaled to
 * fill the frame, its focus point at the middle of what the gauge leaves
 * free. Everything is drawn from story seconds `s` (kayak/story.ts's clock).
 */

const K = W / VIDEO.width;
const FOCUS_Y = 800;
/** The gauge covers the left, so the focus sits right of the middle. */
const NUDGE_X = 76;

let backdrop: Backdrop | undefined;
const theBackdrop = (): Backdrop => (backdrop ??= makeBackdrop());

/** Paints in the short's own screen px, cropped to a 16:9 window round its focus. */
export function wide(ctx: CanvasRenderingContext2D, paint: () => void, nudge = NUDGE_X): void {
  ctx.save();
  ctx.scale(K, K);
  ctx.translate(nudge, 1080 / K / 2 - FOCUS_Y);
  paint();
  ctx.restore();
}

/** Water pouring off the whale: streaming as it bursts up, dripping while it holds its head up, gushing as it spits. */
const pourAt = (s: number): number =>
  Math.max(ramp(s, BURST_S + 0.1, WIDE_S) * (1 - ramp(s, SHUT_S + 0.8, 7.6)), 0.3 * window01(s, 7.6, SPAT_AT + 0.9, 0.3), window01(s, SPAT_AT, SPAT_AT + 0.9, 0.15));

export interface WorldLook {
  /** The cutaway into the whale's head shows (story.ts times it by s). */
  readonly cutaway?: boolean;
  /** 0 .. 1 daylight reaching down to the whale while it's still under water. */
  readonly lit?: number;
  /** 0 .. 1 the "!" over his head. */
  readonly alarm?: number;
}

/** The world at story second `s` through view `v`; `t` is the scene's clock (the swell, the pen's boil). */
export function drawStrait(ctx: CanvasRenderingContext2D, s: number, v: View, t: number, look: WorldLook = {}): void {
  const boil = Math.floor(t * 8) % 3;
  const whale = whaleAt(s, t);
  const adrian = adrianAt(s, t);
  drawBehind(ctx, theBackdrop(), v, t);
  ctx.save();
  ctx.translate(540, FOCUS_Y);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.x, -v.y);
  drawPaddler(ctx, dadAt(s, t), DELL, boil, t, 23);
  drawWhaleBack(ctx, whale, boil);
  const spat = s >= SPAT_AT;
  if (adrian && !spat) drawPaddler(ctx, adrian, ADRIAN, boil, t, 11);
  drawWhaleFront(ctx, whale, boil);
  if (adrian && spat) drawPaddler(ctx, adrian, ADRIAN, boil, t, 11);
  ctx.restore();
  if (look.cutaway) drawGullet(ctx, v, whale);
  if (look.cutaway) drawCutaway(ctx, v, whale, s, t, boil);
  drawPouring(ctx, v, whale, pourAt(s), t);
  drawWaterFront(ctx, v, t);
  if (look.lit) daylight(ctx, v, onWhale(whale, { x: 330, y: 40 }), look.lit);
  drawChurn(ctx, v, whale, s > BURST_S - 0.1 && s < 16 ? 1 : 0, t, boil);
  drawSpray(ctx, v, { x: whale.x + 120, y: 0 }, s - BURST_S, 1.3);
  drawSpray(ctx, v, onWhale(whale, { x: 400, y: 0 }), s - SPAT_AT, 0.8);
  const mouth = onWhale(whaleAt(SPAT_AT, t), { x: 420, y: 10 });
  const dir = { x: LAND.x - mouth.x, y: LAND.y - 260 - mouth.y };
  const len = Math.hypot(dir.x, dir.y) || 1;
  drawJet(ctx, v, mouth, { x: dir.x / len, y: dir.y / len }, s - SPAT_AT);
  drawSplashRing(ctx, v, LAND, s - LAND_AT, 220);
  if (!adrian) return;
  const head = toScreen(v, headOf(adrian));
  const r = HEAD_SIZE * v.zoom * adrian.scale;
  drawCough(ctx, { x: head.x + r * 0.4, y: head.y + r * 0.5 }, r * 1.6, s - LAND_AT, boil);
  if (look.alarm) drawAlarm(ctx, { x: head.x + r * 0.2, y: head.y - r * 1.9 }, look.alarm);
}

/** The way down behind the cutaway's window: a dark hole in soft pink, so the window's throat end is never see-through. */
function drawGullet(ctx: CanvasRenderingContext2D, v: View, whale: Parameters<typeof onWhale>[0]): void {
  const at = toScreen(v, onWhale(whale, THROAT));
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(-whale.tilt);
  ctx.scale(v.zoom, v.zoom);
  ctx.fillStyle = '#8f3f45';
  ctx.fillRect(-190, -58, 262, 116);
  ctx.fillStyle = '#b9605f';
  ctx.fillRect(-190, -THROAT_R - 14, 215, THROAT_R * 2 + 28);
  ctx.fillStyle = '#1c0b0d';
  ctx.fillRect(-190, -THROAT_R, 200, THROAT_R * 2);
  ctx.restore();
}

/** Light from above picking the rising whale out of the murk. */
function daylight(ctx: CanvasRenderingContext2D, v: View, at: { readonly x: number; readonly y: number }, a: number): void {
  const p = toScreen(v, at);
  const r = 520 * v.zoom;
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, `rgba(170,214,204,${(0.42 * a).toFixed(3)})`);
  g.addColorStop(1, 'rgba(170,214,204,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'color-dodge';
  ctx.fillStyle = g;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();
}
