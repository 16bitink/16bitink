import { INK } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface } from '../sea';
import { drawRings } from '../shapes';
import { T } from '../timeline';
import { ease, GREEN, PAPER, PAPER_ON_INK, win, YELLOW_ON_INK } from '../ui';
import { animal, caption, sea, type Scene } from './kit';

/**
 * Step 4's silent hunting: a chatty pod of fish-eating residents pulses
 * sound rings (the harbour seal's ear twitches, "!"), then a pod of Bigg's
 * orcas glides in with no rings at all (the seal stays calm), and a mute
 * toggle flips on the orca's flank on "Silent mode: ON".
 */

function seal(ctx: CanvasRenderingContext2D, t: number, alarmed: number): void {
  animal(ctx, 'harbourSeal', { x: 1360, y: 860, length: 420, t });
  if (alarmed > 0) drawText(ctx, '!', { x: 1420, y: 700 - 10 * Math.sin(t * 20), size: 110, maxWidth: 80 }, 700, alarmed, YELLOW_ON_INK);
  drawText(ctx, 'HARBOUR SEAL', { x: 1560, y: 980, size: 34, maxWidth: 400 }, 700, 1, PAPER_ON_INK);
}

function toggle(ctx: CanvasRenderingContext2D, x: number, y: number, on: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = on > 0.5 ? GREEN : '#c9c9c9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(x - 70, y - 36, 140, 72, 36);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(x - 34 + 68 * on, y, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'SILENT MODE: ON', { x, y: y + 72, size: 40, maxWidth: 420 }, 700, a, YELLOW_ON_INK);
}

export const SILENT: Scene = {
  from: T.quiet - 1.7,
  to: T.hereOn - 0.1,
  draw: (ctx, t) => {
    sea(ctx, 'shore', t);
    drawSurface(ctx, 110, t, ['#b9c7cf', '#e6edf0']);
    const chatty = 1 - ease((t - T.listen - 0.6) / 0.6);
    for (let k = 0; k < 3; k++) {
      const x = 180 + k * 230 + 30 * Math.sin(t + k);
      animal(ctx, 'orca', { x, y: 330 + k * 60, length: 420, t: t + k });
      drawRings(ctx, x + 40, 330 + k * 60, t + k * 0.3, chatty);
    }
    caption(ctx, 'FISH-EATING RESIDENTS · CHATTY', 520, 200, chatty, t, 0, undefined, 36);
    const quiet = ease((t - T.listen + 0.4) / 1.6);
    for (let k = 0; k < 3; k++) animal(ctx, 'orca', { x: 2100 - 1400 * quiet + k * 260, y: 560 + k * 70, length: 440, t: t + 7 + k, alpha: Math.min(1, quiet * 2) });
    caption(ctx, "BIGG'S ORCAS (MAMMAL HUNTERS) · NEAR-SILENT", 1050, 460, ease((t - T.listen) / 0.4), t, T.listen, 'REPORTED', 36, 1100);
    caption(ctx, 'DEECKE ET AL. 2005', 1050, 505, ease((t - T.listen - 0.4) / 0.4), t, 0, undefined, 26);
    seal(ctx, t, chatty * (Math.sin(t * 6) > 0 ? 1 : 0.6));
    toggle(ctx, 1000, 700, ease((t - T.silent - 0.3) / 0.25), win(t, T.silent, Infinity, 0.2));
  },
};
