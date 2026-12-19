import { INK, PAPER } from '../../../../src/art/pen';
import { drawStingray } from '../../sharksize/art/stingray';
import { drawYouFigure } from '../../sharksize/art/you';
import { drawCard, drawText } from '../../swallowyou/text';
import { drawSurface } from '../sea';
import { drawFin } from '../shapes';
import { T } from '../timeline';
import { ease, INK_ON_PAPER, stamp, strike, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, noteCard, sea, type Scene } from './kit';
import { drawLine, lerpCam, LINE, slotLabel, slotOf, type Line, type LineCam } from './lineup';

/**
 * The twist (block 15) and the close's line-up (block 16). The camera runs
 * along the ladder (herring, great white, blue whale), small yous pop in
 * beside every animal, and on "YOU" the locked card bursts open; the
 * "orcas eat humans?" ghost gets its stamp, the 1972 bite is a plain card.
 * Then the gift: an orca rises beside a small boat holding a ray crosswise
 * like a present, and waits; the counted cases fill in around it.
 */

const AT = (line: Line, id: Parameters<typeof slotOf>[0], scale: number): LineCam => {
  const s = slotOf(id, line);
  return { focus: s.x + s.length / 2, scale };
};

function lineCam(t: number, line: Line): LineCam {
  if (t < T.white15 - 0.3) return lerpCam(AT(line, 'herring', 150), AT(line, 'harbourSeal', 110), along(t, T.herring15, T.white15 - 0.3));
  if (t < T.blue15 - 0.2) return lerpCam(AT(line, 'harbourSeal', 110), AT(line, 'greatWhite', 70), along(t, T.white15 - 0.3, T.white15 + 0.4));
  return lerpCam(AT(line, 'greatWhite', 70), line.whole, along(t, T.blue15 - 0.2, T.blue15 + 0.8));
}

function burst(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.you15, T.noConfirmed + 0.2, 0.2);
  if (a <= 0) return;
  const pop = 1 + 0.3 * Math.max(0, 1 - (t - T.you15) / 0.3);
  ctx.save();
  ctx.translate(960, 330);
  ctx.scale(pop, pop);
  drawCard(ctx, -420, -130, 840, 260, a * 0.96, YELLOW);
  drawYouFigure(ctx, -300, 100, 200, t, a);
  drawText(ctx, "THE ONE THEY DON'T HUNT", { x: 60, y: -10, size: 58, maxWidth: 620 }, 700, a, INK_ON_PAPER);
  drawText(ctx, 'YOU', { x: 60, y: 60, size: 64, maxWidth: 300 }, 700, a, INK_ON_PAPER);
  ctx.restore();
}

function ghostHumans(ctx: CanvasRenderingContext2D, t: number): void {
  const a = win(t, T.noConfirmed, T.bite - 0.2, 0.3);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 4;
  ctx.strokeRect(560, 200, 800, 130);
  ctx.restore();
  drawText(ctx, '"ORCAS EAT HUMANS?"', { x: 960, y: 265, size: 64, maxWidth: 760 }, 700, a, { fill: PAPER, halo: INK });
  strike(ctx, 960, 265, 700, t, T.noConfirmed + 0.9, a);
  stamp(ctx, 'FALSE (WILD)', 1320, 340, t, T.noConfirmed + 0.6, a, 40, -0.1);
  caption(ctx, '0 CONFIRMED WILD KILLS', 960, 420, a * ease((t - T.noConfirmed - 1) / 0.3), t, T.noConfirmed + 1, 'REPORTED', 46);
}

/** The twist over a line-up (the whole ladder's by default; a shorter cut passes its own). */
export function twistOver(line: Line): Scene['draw'] {
  return (ctx, t) => {
    const c = lineCam(t, line);
    drawLine(ctx, t, c, ease((t - T.standing) / 0.6), 0, line);
    slotLabel(ctx, c, 'herring', 'A HERRING', win(t, T.herring15, T.white15, 0.25), line);
    slotLabel(ctx, c, 'greatWhite', 'A GREAT WHITE', win(t, T.white15, T.blue15, 0.25), line);
    slotLabel(ctx, c, 'blue', 'A BLUE WHALE', win(t, T.blue15, T.standing, 0.25), line);
    drawText(ctx, 'ONE ANIMAL NEXT TO EVERY ONE OF THEM', { x: 960, y: 980, size: 48, maxWidth: 1600 }, 700, win(t, T.standing, T.you15, 0.3), YELLOW_ON_INK);
    burst(ctx, t);
    ghostHumans(ctx, t);
    noteCard(ctx, { x: 460, y: 180, w: 1000, h: 200 }, win(t, T.bite, Infinity, 0.3), ['1972 · SURFER HANS KRETSCHMER', 'BITTEN · ~100 STITCHES'], 54);
    stamp(ctx, 'REPORTED', 1380, 200, t, T.bite + 0.6, win(t, T.bite, Infinity, 0.3), 30, 0.08);
  };
}

export const TWIST: Scene = {
  from: T.lookAgain - 0.2,
  to: T.strange - 0.2,
  draw: twistOver(LINE),
};

// ---------------------------------------------------------------- the gift

export const SURF = 520;

export function boat(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  // Two watchers leaning over the rail (dark silhouettes, no faces).
  ctx.fillStyle = '#1d2733';
  for (const [hx, lean] of [[440, 0.25], [520, 0.1]] as const) {
    ctx.save();
    ctx.translate(hx, 470);
    ctx.rotate(lean);
    ctx.beginPath();
    ctx.roundRect(-18, -78, 36, 80, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -98, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Cabin with windows.
  ctx.fillStyle = '#e9eef2';
  ctx.beginPath();
  ctx.roundRect(230, 400, 170, 72, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3d5a73';
  for (let k = 0; k < 3; k++) ctx.fillRect(248 + k * 50, 416, 34, 26);
  ctx.strokeRect(236, 386, 4, 16);
  // Hull: white topsides over a red waterline.
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(150, 466);
  ctx.lineTo(640, 466);
  ctx.quadraticCurveTo(625, 520, 585, 548);
  ctx.lineTo(225, 548);
  ctx.quadraticCurveTo(170, 520, 150, 466);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b8352c';
  ctx.beginPath();
  ctx.moveTo(196, 528);
  ctx.lineTo(606, 528);
  ctx.quadraticCurveTo(598, 540, 585, 548);
  ctx.lineTo(225, 548);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(170, 486);
  ctx.lineTo(628, 486);
  ctx.stroke();
  ctx.restore();
}

export function giver(ctx: CanvasRenderingContext2D, t: number): void {
  const rise = along(t, T.strange - 0.2, T.thirtyFour);
  const back = along(t, T.tookBack, T.tookBack + 1.6);
  const x = 700 + 500 * back;
  const y = SURF + 260 - 230 * rise + 120 * back;
  animal(ctx, 'orca', { x, y, length: 760, t, tilt: 0.55 * rise * (1 - back), gulp: 0.25 });
  drawStingray(ctx, x + 40, y - 20 - 120 * 0.55 * rise * (1 - back), 230, -1, t);
  if (back > 0) {
    drawFin(ctx, 1500, SURF + 6, 110, -1, back);
    drawFin(ctx, 1640, SURF + 6, 100, -1, back);
  }
}

const PLACES = ['CALIFORNIA', 'EASTERN TROPICAL PACIFIC', 'NEW ZEALAND', 'PATAGONIA', 'NORWAY'];

export const GIFT: Scene = {
  from: T.strange - 0.2,
  to: T.boats - 2.2,
  draw: (ctx, t) => {
    sea(ctx, 'blue', t);
    drawSurface(ctx, SURF, t);
    boat(ctx);
    giver(ctx, t);
    caption(ctx, '34 TIMES · ABOUT 20 YEARS', 1180, 78, ease((t - T.thirtyFour) / 0.3), t, T.thirtyFour, 'REPORTED', 58, 900);
    caption(ctx, '21 ON BOATS · 11 IN THE WATER · 2 ON SHORE', 1180, 142, ease((t - T.thirtyFour - 1.4) / 0.3), t, 0, undefined, 48, 1100);
    caption(ctx, 'TOWERS ET AL. 2025', 1180, 194, ease((t - T.thirtyFour - 1.4) / 0.3), t, 0, undefined, 34, 600);
    PLACES.forEach((p, k) => drawText(ctx, `● ${p}`, { x: 1220, y: 262 + k * 58, size: 46, maxWidth: 680, left: true }, 700, win(t, T.across + k * 0.35, T.fish15 - 0.2, 0.25), { fill: '#ff6a5c', halo: '#1a0604' }));
    noteCard(ctx, { x: 1180, y: 236, w: 700, h: 210 }, win(t, T.fish15, T.waited - 0.2, 0.3), ['GIFTS', 'FISH · BIRDS · RAYS', 'ONE PIECE OF SEAWEED'], 48);
    drawText(ctx, '…', { x: 820, y: 240, size: 120, maxWidth: 200 }, 700, win(t, T.waited, T.tookBack, 0.25), YELLOW_ON_INK);
    caption(ctx, 'ALL BUT 1 CASE: IT WAITED', 1400, 300, win(t, T.waited, T.caution - 0.2, 0.3), t, 0, undefined, 44, 900);
    caption(ctx, 'X7 RE-OFFERED', 1400, 370, win(t, T.seven15, T.caution - 0.2, 0.3), t, 0, undefined, 52, 600);
    noteCard(ctx, { x: 50, y: 800, w: 1160, h: 200 }, win(t, T.caution, Infinity, 0.3), ['AUTHORS: PLAY, CULTURE, RELATIONSHIPS…', 'OR NOT KINDNESS AT ALL · THEY URGE CAUTION'], 48);
  },
};

/** The close's line-up (the whole ladder's by default; a shorter cut passes its own). */
export function lineupOver(line: Line): Scene['draw'] {
  return (ctx, t) => {
    drawLine(ctx, t, line.whole, 0, ease((t - T.presents) / 0.4), line);
    drawText(ctx, 'EVERYTHING… EXCEPT THE ONE THEY BRING PRESENTS', { x: 960, y: 140, size: 52, maxWidth: 1700 }, 700, win(t, T.presents, T.which16, 0.3), YELLOW_ON_INK);
    drawText(ctx, 'WHICH HUNT?', { x: 960, y: 180, size: 110, maxWidth: 1200 }, 700, ease((t - T.which16) / 0.3), YELLOW_ON_INK);
  };
}

export const LINEUP: Scene = {
  from: T.notPeople + 0.7,
  to: T.start16 - 0.3,
  draw: lineupOver(LINE),
};
