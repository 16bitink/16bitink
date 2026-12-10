import { INK, PAPER } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import type { Verdict } from '../ladder';
import { drawSurface } from '../sea';
import { T } from '../timeline';
import { chip, ease, GREEN, PAPER_ON_INK, stamp, textWidth, win, YELLOW } from '../ui';
import { along, animal, noteCard, sea, type Scene } from './kit';

/**
 * Block 16, the Iberian orcas: a sailboat from below, a small orca nudges
 * its rudder and the rudder snaps off and spins away (the crew are
 * silhouettes on deck, nobody in the water, no sinking drama); the counts
 * (all REPORTED), the "revenge" ghost stamped UNPROVEN, the two theories,
 * then a target on the rudder and a check on the crew.
 */

const SURF = 360;
const BOW = 760;
const BOAT = 760;
const STERN = BOW + BOAT * 0.86;

function row(ctx: CanvasRenderingContext2D, text: string, y: number, t: number, at: number, until: number, v: Verdict): void {
  const a = win(t, at, until, 0.3);
  if (a <= 0) return;
  drawText(ctx, text, { x: 60, y, size: 40, maxWidth: 1180, left: true }, 700, a, PAPER_ON_INK);
  const w = textWidth(ctx, text, 40, 700, 1180);
  stamp(ctx, v, 60 + w + 110, y + 2, t, at + 0.35, a, 24);
}

function crew(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = '#1a1d22';
  for (const x of [BOW + 300, BOW + 420]) {
    ctx.beginPath();
    ctx.arc(x, SURF - 120, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 10, SURF - 108, 20, 44);
  }
  const ok = ease((t - T.notPeople) / 0.3);
  if (ok > 0) drawText(ctx, '✓', { x: BOW + 360, y: SURF - 190, size: 80, maxWidth: 120 }, 700, ok, { fill: GREEN, halo: '#06140a' });
}

function rudder(ctx: CanvasRenderingContext2D, t: number): void {
  const off = along(t, T.rudders - 0.2, T.rudders + 1.6);
  const x = STERN + 260 * off;
  const y = SURF + 70 + 340 * off * off;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(off * 5);
  ctx.fillStyle = '#3a2c22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillRect(-16, -60, 32, 130);
  ctx.strokeRect(-16, -60, 32, 130);
  ctx.restore();
  const target = win(t, T.eitherWay, Infinity, 0.3);
  if (target <= 0) return;
  ctx.save();
  ctx.globalAlpha = target;
  ctx.strokeStyle = '#ff6a5c';
  ctx.lineWidth = 6;
  for (const r of [50, 90]) {
    ctx.beginPath();
    ctx.arc(STERN, SURF + 70, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function salmonHat(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  if (a <= 0) return;
  animal(ctx, 'orca', { x: 1320, y: 860, length: 420, t, alpha: a });
  animal(ctx, 'chinook', { x: 1390, y: 790, length: 160, t, alpha: a, tilt: 0.1 });
}

export const RUDDER: Scene = {
  from: T.boats - 2.5,
  to: T.notPeople + 0.7,
  draw: (ctx, t) => {
    sea(ctx, 'blue', t);
    drawSurface(ctx, SURF, t);
    animal(ctx, 'sailboat', { x: BOW, y: SURF - BOAT * 0.04, length: BOAT, t });
    crew(ctx, t);
    const nudge = along(t, T.since2020, T.rudders) * (1 - along(t, T.rudders + 0.4, T.hundreds + 1));
    animal(ctx, 'orca', { x: STERN + 40 - 30 * Math.sin(t * 6) * nudge, y: SURF + 230 - 60 * nudge, length: 380, t, tilt: 0.3 * nudge, alpha: 0.4 + 0.6 * ease((t - T.since2020) / 0.6) });
    rudder(ctx, t);
    chip(ctx, 'STRAIT OF GIBRALTAR · SPAIN · PORTUGAL · SINCE 2020', 60, 60, ease((t - T.since2020) / 0.3));
    row(ctx, 'HUNDREDS OF INTERACTIONS (~500 TO 700+, COUNTS DIFFER)', 600, t, T.hundreds, T.revenge - 0.2, 'REPORTED');
    row(ctx, "BOATS SUNK: AT LEAST 6 (SPAIN'S GOVT) · 8 ON ONE LIST", 670, t, T.sunk, T.revenge - 0.2, 'REPORTED');
    row(ctx, 'PEOPLE HURT: 0 · CREWS RESCUED', 740, t, T.nobody, T.revenge - 0.2, 'REPORTED');
    row(ctx, '~1 IN 5 LEFT A BOAT DISABLED', 810, t, T.oneInFive, T.revenge - 0.2, 'REPORTED');
    const rev = win(t, T.revenge, T.gladis - 0.2, 0.3);
    if (rev > 0) {
      ctx.save();
      ctx.globalAlpha = rev;
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 4;
      ctx.strokeRect(260, 640, 780, 120);
      ctx.restore();
      drawText(ctx, '"ORCAS TAKE REVENGE"', { x: 650, y: 700, size: 60, maxWidth: 740 }, 700, rev, PAPER_ON_INK);
      stamp(ctx, 'UNPROVEN', 980, 780, t, T.unproven, rev, 44, -0.1);
    }
    const g = win(t, T.gladis, T.eitherWay - 0.2, 0.3);
    noteCard(ctx, { x: 60, y: 560, w: 1100, h: 200 }, g, ["ONE FEMALE, 'WHITE GLADIS'", 'A SCARY RUN-IN', 'COPIED BY THE YOUNG · LOPEZ FERNANDEZ ET AL. 2022'], 44);
    stamp(ctx, 'UNPROVEN', 1060, 580, t, T.gladis + 0.6, g, 30, 0.1);
    const f = win(t, T.fad, T.eitherWay - 0.2, 0.3);
    noteCard(ctx, { x: 60, y: 790, w: 1100, h: 160 }, f, ['A FAD', "LIKE THE PACIFIC 'SALMON HAT' TREND"], 44);
    stamp(ctx, 'UNPROVEN', 1060, 810, t, T.fad + 0.6, f, 30, 0.1);
    salmonHat(ctx, t, f);
    drawText(ctx, 'THE RUDDER… NOT THE PEOPLE', { x: 1300, y: 900, size: 52, maxWidth: 1000 }, 700, win(t, T.eitherWay, Infinity, 0.3), { fill: YELLOW, halo: '#140d02' });
  },
};
