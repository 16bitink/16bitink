import { smooth } from '../short';
import { drawText, PAPER_ON_INK, YELLOW_ON_INK } from '../swallowyou/text';
import { drawMeal } from './art/meals';
import { whales } from './art/roster';
import { drawBubble } from './hud';
import { T } from './timeline';

/**
 * The humpback's bubble net (~3:53), seen from below: a spiral of bubbles
 * rises and closes into a ring around a silver herring ball and a pink krill
 * cloud; the humpback rises nose-up through the middle, mouth open, and
 * gulps the lot on "GULP!". A net made of its own breath.
 */

const W = 1920;
const H = 1080;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));

export const BUBBLENET = { from: T.net - 0.3, to: T.breath + 1.1 } as const;

const CENTRE = { x: 960, y: 330 } as const;

export function drawBubblenet(ctx: CanvasRenderingContext2D, t: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#9fd3ea');
  g.addColorStop(0.18, '#3b86b8');
  g.addColorStop(1, '#06182a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Light from the surface.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#e9f6ff';
  for (let k = 0; k < 6; k++) {
    const x = 200 + k * 320 + 30 * Math.sin(t * 0.7 + k);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 60, 0);
    ctx.lineTo(x + 180, H);
    ctx.lineTo(x + 80, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const gulp = t >= T.gulp9;
  const eaten = ease((t - T.gulp9) / 0.35);
  // The prey in the middle: krill cloud and herring ball.
  if (eaten < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - eaten;
    drawMeal(ctx, 'krill', CENTRE.x - 60, CENTRE.y + 20, 360, 1, t);
    for (let k = 0; k < 24; k++) {
      const a = k * 2.39996 + t * 1.8;
      const r = 30 + ((k * 13) % 90);
      drawMeal(ctx, 'herring', CENTRE.x + 60 + Math.cos(a) * r, CENTRE.y + Math.sin(a) * r * 0.5, 42, Math.cos(a + 1.57) > 0 ? 1 : -1, t + k);
    }
    ctx.restore();
  }
  // The spiral: bubbles laid in a rising spiral that closes into a ring.
  const spin = ease((t - T.net) / (T.krill9 + 1 - T.net));
  const n = Math.round(70 * spin);
  for (let k = 0; k < n; k++) {
    const u = k / 70;
    const ang = u * Math.PI * 2 * 1.15 + 0.4;
    const rx = 420 * (1.25 - 0.25 * u);
    const rise = Math.max(0, 1 - (t - T.net - u * 2.6) * 0.05);
    const x = CENTRE.x + Math.cos(ang) * rx;
    const y = CENTRE.y + Math.sin(ang) * rx * 0.24 + 60 * rise + 6 * Math.sin(t * 3 + k);
    drawBubble(ctx, x, y, 10 + (k % 4) * 4, 1 - 0.6 * eaten);
  }
  // The humpback rises nose-up through the middle.
  const up = ease((t - T.comesUp + 1.6) / 2.4);
  const len = 900;
  const nose = { x: CENTRE.x + 30, y: H + 80 - (H + 80 - (CENTRE.y + 40)) * up };
  const open = gulp ? 1 - eaten : ease((t - T.comesUp) / 1);
  whales().humpback.draw(ctx, { x: nose.x, y: nose.y, length: len, gulp: open, t, tilt: Math.PI / 2 });
  drawText(ctx, 'A NET MADE OF BUBBLES', { x: W / 2, y: 820, size: 60, maxWidth: 1400 }, 700, ease((t - T.net - 0.4) / 0.3) * (1 - ease((t - T.comesUp + 0.6) / 0.3)), PAPER_ON_INK);
  drawText(ctx, 'KRILL + HERRING', { x: CENTRE.x, y: CENTRE.y - 150, size: 44, maxWidth: 800 }, 700, ease((t - T.krill9) / 0.3) * (1 - eaten), PAPER_ON_INK);
  drawText(ctx, 'GULP!', { x: CENTRE.x + 420, y: CENTRE.y - 120, size: 110, maxWidth: 600 }, 700, ease((t - T.gulp9) / 0.15) * (1 - ease((t - T.breath + 0.3) / 0.3)), YELLOW_ON_INK);
  drawText(ctx, 'A FISHING NET MADE OF ITS OWN BREATH', { x: W / 2, y: 960, size: 54, maxWidth: 1600 }, 700, ease((t - T.breath + 1) / 0.3), YELLOW_ON_INK);
}
