import { INK } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface } from '../sea';
import { T } from '../timeline';
import { chip, ease, stamp, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, noteCard, sea, W, type Scene } from './kit';

/**
 * Block 10's bodyguards: two humpbacks barrel in, long white flippers
 * flashing, and wedge between an orca pod and a seal on a small floe, then
 * between orcas and an ocean sunfish; the tally (Pitman et al. 2017), a
 * SECURITY vest, "only the calves", and pilot whales' round heads rising at
 * the horizon on "back away from".
 */

const SURF = 250;

function floe(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#f4fbff';
  ctx.fillRect(1440, SURF - 22 + 4 * Math.sin(t * 2), 300, 40);
  ctx.restore();
  animal(ctx, 'harbourSeal', { x: 1500, y: SURF - 40 + 4 * Math.sin(t * 2), length: 230, t, alpha: a });
}

function vest(ctx: CanvasRenderingContext2D, x: number, y: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = YELLOW;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y - 70, 240, 140, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'SECURITY', { x: x + 120, y, size: 44, maxWidth: 220 }, 700, a, { fill: INK, halo: YELLOW });
}

function pilotHeads(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.backAway, Infinity, 0.4);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#0d0f12';
  for (let k = 0; k < 7; k++) {
    const rise = ease((t - T.backAway - k * 0.12) / 0.6) * 30;
    ctx.beginPath();
    ctx.arc(1000 + k * 110, SURF + 10 - rise, 26, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
}

export const HUMPBACK: Scene = {
  from: T.help - 0.2,
  to: T.iceland - 0.3,
  draw: (ctx, t) => {
    sea(ctx, 'kelp', t);
    drawSurface(ctx, SURF, t, ['#a9c3cf', '#e2edf1']);
    const sunfish = along(t, T.sunfish - 0.4, T.sunfish + 0.4);
    floe(ctx, t, 1 - sunfish);
    if (sunfish > 0) animal(ctx, 'sunfish', { x: 1580, y: 190, length: 230, t, alpha: sunfish * (1 - along(t, T.calves - 0.2, T.calves + 0.3)) });
    const retreat = along(t, T.shielded + 0.5, T.bodyguards);
    for (let k = 0; k < 3; k++) animal(ctx, 'orca', { x: 420 - 180 * retreat + k * 40, y: 450 + k * 150, length: 420, t: t + k, face: 1 });
    const inU = along(t, T.humpbacks - 0.4, T.crash + 1.4);
    for (let k = 0; k < 2; k++) animal(ctx, 'humpback', { x: 2300 - 1450 * inU + k * 140, y: 470 + k * 260, length: 760, t: t + k * 2, beat: t * 3 + k });
    vest(ctx, 1080, 560, win(t, T.bodyguards, Infinity, 0.25));
    caption(ctx, 'HUMPBACKS CRASH ORCA HUNTS', W / 2, 1010, win(t, T.crash, T.study115, 0.3), t, 0, undefined, 46);
    noteCard(ctx, { x: 620, y: 272, w: 860, h: 200 }, win(t, T.study115, T.calves - 0.2, 0.3), ['115 INTERACTIONS REVIEWED', 'HUMPBACKS STARTED 57%', 'PITMAN ET AL. 2017 · MAR. MAMM. SCI.'], 46);
    caption(ctx, 'SHIELDED A SEAL', 1660, 215, win(t, T.shielded, T.sunfish - 0.3, 0.25), t, T.study115 + 0.6, 'MEASURED', 40, 500);
    caption(ctx, '…AND A SUNFISH', 1690, 350, win(t, T.sunfish, T.calves - 0.2, 0.25), t, 0, undefined, 44, 500);
    drawText(ctx, 'OCEAN BODYGUARDS', { x: 1200, y: 400, size: 40, maxWidth: 500 }, 700, win(t, T.bodyguards, T.calves - 0.2, 0.25), YELLOW_ON_INK);
    noteCard(ctx, { x: 620, y: 272, w: 860, h: 200 }, win(t, T.calves, Infinity, 0.3), ['ORCAS APPROACHED HUMPBACKS 27 TIMES', 'THEY ATTACKED 85% · ONLY CALVES', 'PITMAN ET AL. 2017'], 46);
    stamp(ctx, 'MEASURED', 700, 462, t, T.calves + 0.6, win(t, T.calves, Infinity, 0.3), 28, 0.08);
    pilotHeads(ctx, t);
    chip(ctx, 'HUMPBACKS VS ORCAS', 60, 960, ease((t - T.humpbacks) / 0.3) * (1 - ease((t - T.crash) / 0.3)));
  },
};
