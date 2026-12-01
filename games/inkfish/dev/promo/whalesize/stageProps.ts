import { smooth } from '../short';
import { drawYouFigure } from '../sharksize/art/you';
import { drawMeal } from './art/meals';
import { GROUND_Y, snoutOf, toScreen, type Camera } from './camera';
import { STEPS, YOU_M } from './ladder';
import { T } from './timeline';

/**
 * The stage's light and its small props: the vaquita's low light (dim
 * green-grey water, one soft shaft of light, the colour draining on "very,
 * very rare" and warming on "still here"), the narwhal's halibut flat on the
 * sand, eight of you lying head to toe under the gray whale, and the puff of
 * sand from its scoop.
 */

const W = 1920;
const H = 1080;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
const plateau = (t: number, a: number, b: number, fin = 0.6, fout = 0.6): number => ease((t - a) / fin) * (1 - ease((t - b + fout) / fout));

const PORPOISE = STEPS.findIndex((s) => s.id === 'porpoise');

/** How dim the water is: the vaquita's step, darker on "rare", eased back up as the porpoise arrives. */
const dimOf = (t: number): number => 0.5 * plateau(t, T.smallest0 + 0.3, STEPS[PORPOISE]!.from + 1.2, 0.8, 1.2) + 0.15 * plateau(t, T.rare, T.stillHere, 0.5, 0.8);

/** Under the animals: the dim green-grey wash and the soft shaft of light (warmer on "still here"). */
export function lowLight(ctx: CanvasRenderingContext2D, t: number): void {
  const dim = dimOf(t);
  if (dim <= 0) return;
  ctx.save();
  ctx.globalAlpha = dim;
  ctx.fillStyle = '#0b2420';
  ctx.fillRect(0, 0, W, H);
  const warm = plateau(t, T.stillHere, T.step2 + 0.5, 0.5, 0.6);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, warm > 0.1 ? `rgba(255,226,170,${0.35 + 0.25 * warm})` : 'rgba(210,235,220,0.35)');
  g.addColorStop(1, 'rgba(210,235,220,0)');
  ctx.globalAlpha = Math.min(1, dim * 1.6);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(720, 0);
  ctx.lineTo(980, 0);
  ctx.lineTo(1260, GROUND_Y);
  ctx.lineTo(520, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Over the whole stage: the colour drains on "very, very rare" (no gore, just grief). */
export function drainColour(ctx: CanvasRenderingContext2D, t: number): void {
  const a = 0.55 * plateau(t, T.rare, T.stillHere, 0.6, 0.7);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = 'hsl(0,0%,50%)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawStageProps(ctx: CanvasRenderingContext2D, t: number, cam: Camera): void {
  // The narwhal's halibut, flat on the sand.
  const fish = plateau(t, T.halibut - 0.4, T.tooth, 0.5, 0.5);
  if (fish > 0) {
    const p = toScreen(cam, { x: snoutOf(4.6).x + 1.4, y: 0.1 });
    ctx.save();
    ctx.globalAlpha = fish;
    drawMeal(ctx, 'halibut', p.x, p.y, 0.9 * cam.scale, -1, t);
    ctx.restore();
  }
  // Eight of you, lying head to toe under the gray whale.
  const lie = plateau(t, T.lieDown, T.range8 + 1.4, 0.4, 0.5);
  if (lie > 0) {
    const h = YOU_M * cam.scale;
    const x0 = toScreen(cam, { x: snoutOf(13.7).x, y: 0 }).x;
    for (let k = 0; k < 8; k++) {
      const u = ease((t - T.lieDown - k * 0.12) / 0.3);
      ctx.save();
      ctx.globalAlpha = lie * u;
      ctx.translate(x0 + (k + 1) * h, GROUND_Y - h * 0.16);
      ctx.rotate(-Math.PI / 2);
      drawYouFigure(ctx, 0, 0, h, t);
      ctx.restore();
    }
  }
  // The scoop's sand cloud at the gray whale's mouth.
  // It hands over to the painting's own plume (gray.ts pours sediment from the mouth while it gapes, from the amphipods' gulp - 1.8 s), never both at once.
  const puff = plateau(t, T.mud, T.amphipods - 0.9, 0.6, 0.7);
  if (puff > 0) {
    const p = toScreen(cam, { x: snoutOf(13.7).x + 0.6, y: 0.4 });
    ctx.save();
    for (let k = 0; k < 22; k++) {
      const a = k * 2.39996 + t * 0.5;
      const r = cam.scale * (0.4 + 1.6 * ((k * 0.618) % 1)) * ease((t - T.mud) / 1.5);
      ctx.globalAlpha = puff * 0.28;
      ctx.fillStyle = '#c2ab80';
      ctx.beginPath();
      ctx.arc(p.x - Math.cos(a) * r, p.y - Math.abs(Math.sin(a)) * r * 0.6, cam.scale * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
