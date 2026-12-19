import { drawYou } from '../../everysize/hud';
import { drawYouFigure } from '../../sharksize/art/you';
import { drawText } from '../../swallowyou/text';
import { drawHuntCard } from '../hud';
import { STEPS, type Step } from '../ladder';
import { drawSurface } from '../sea';
import { drawFin } from '../shapes';
import { T } from '../timeline';
import { ease, PAPER_ON_INK, stamp, win, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, sea, W, type Scene } from './kit';

/**
 * The cold open (block 1): an orca mid-lunge, too big for the frame, jaw
 * open in a bursting herring ball, a tiny you in front of it (it closes on
 * herring, never on you); the twelve hunts flick into the HUNT 0/12 card,
 * the range 14 in → 72 ft, the two references to scale, the four stamps,
 * two one-second previews (a lone fin circling a great white's shadow, five
 * fins racing at an ice floe), the locked card, and the slam down to the
 * smallest.
 */

function herringBall(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, r: number, n: number, alpha: number): void {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + t * (0.6 + (k % 3) * 0.15);
    const rr = r * (0.45 + ((k * 37) % 11) / 20);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr * 0.6;
    animal(ctx, 'herring', { x, y, length: 70 + (k % 4) * 8, t: t + k, face: Math.sin(a) > 0 ? -1 : 1, alpha });
  }
}

/** 0–12 s: the lunge, you, the twelve hunts. */
export function lunge(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'blue', t);
  const jaw = 1 - ease((t - T.you0 + 0.6) / 0.5);
  const back = ease((t - T.twelve0) / 3);
  herringBall(ctx, t, 760, 520, 420 + 200 * ease(t / 3), 34, 1 - back * 0.4);
  animal(ctx, 'orca', { x: 820 + 500 * back, y: 300 + 120 * back, length: 2700 - 900 * back, t, gulp: jaw, tilt: 0.55 - 0.3 * back });
  const you = { x: 430, y: 760 };
  drawYouFigure(ctx, you.x, you.y, 110, t);
  drawYou(ctx, you.x, you.y - 130, t, ease((t - 2.4) / 0.3), 0.8);
  const lab = win(t, T.you0, T.twelve0 + 0.8, 0.25);
  caption(ctx, 'YOU · 5 FT 9 IN (1.75 M)', 430, 860, lab, t, 0);
  caption(ctx, 'ORCA · 25 FT (7.6 M) · MALE', 1350, 960, lab, t, T.you0 + 0.2, 'REPORTED');
}

/** The hunt icons (the twelve by default) small to big, flying up into the HUNT card; the range under them. */
export function icons(ctx: CanvasRenderingContext2D, t: number, steps: readonly Step[] = STEPS): void {
  const a = win(t, T.twelve0, T.everyAnimal0, 0.3);
  if (a <= 0) return;
  const span = 11 / Math.max(1, steps.length - 1);
  steps.forEach((st, k) => {
    const u = ease((t - T.twelve0 - k * 0.12) / 0.25);
    const fly = ease((t - T.seventyTwo0 - 0.8 - k * 0.05) / 0.6);
    const len = 40 + 9 * k * span;
    const x0 = 180 + k * 135 * span;
    const x = x0 + (1700 - x0) * fly;
    const y = 300 + (52 - 300) * fly;
    animal(ctx, st.id, { x, y, length: len * (1 - 0.6 * fly), t, alpha: a * u * (1 - fly * 0.9) });
  });
  const r = win(t, T.fourteen0, T.everyAnimal0, 0.3);
  drawText(ctx, '14 IN (36 CM) → 72 FT (22 M)', { x: W / 2, y: 460, size: 76, maxWidth: 1500 }, 700, r, PAPER_ON_INK);
  stamp(ctx, 'ESTIMATED', W / 2 + 470, 530, t, T.seventyTwo0 + 0.6, r, 30);
  drawText(ctx, '+ BONUS: THE ICE', { x: 1740, y: 112, size: 30, maxWidth: 360 }, 700, a * ease((t - T.seventyTwo0 - 1.4) / 0.3), YELLOW_ON_INK);
}

/** 12–18.7 s: the two references to scale, then the four stamps. */
export function references(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'blue', t);
  const k = 190;
  animal(ctx, 'orca', { x: 520, y: 560, length: 7.6 * k, t });
  drawYouFigure(ctx, 330, 900, 1.75 * k, t);
  drawYou(ctx, 330, 900 - 1.75 * k - 20, t, 1, 0.8);
  caption(ctx, 'ORCA · 25 FT (7.6 M)', 1240, 420, ease((t - T.everyAnimal0 - 0.5) / 0.3), t, T.everyAnimal0 + 0.5, 'REPORTED');
  caption(ctx, 'YOU · 5 FT 9 IN (1.75 M)', 360, 990, ease((t - T.everyAnimal0 - 1.6) / 0.3), t, 0);
  const s = ease((t - T.source0) / 0.2);
  (['MEASURED', 'ESTIMATED', 'REPORTED', 'CLAIMED'] as const).forEach((v, i) => stamp(ctx, v, 520 + i * 330, 200, t, T.source0 + 0.1 + i * 0.18, s, 44, -0.08));
}

/** 18.7–23.8 s: the two previews. */
function previews(ctx: CanvasRenderingContext2D, t: number): void {
  if (t < T.seals0) {
    sea(ctx, 'cape', t);
    animal(ctx, 'greatWhite', { x: 760, y: 640, length: 700, t, alpha: 0.55 });
    drawSurface(ctx, 140, t);
    const a = (t - T.white0) * 2.4;
    drawFin(ctx, 960 + Math.cos(a) * 420, 150 + Math.sin(a) * 6, 120, Math.sin(a) > 0 ? -1 : 1);
    caption(ctx, 'A GREAT WHITE… ONE ORCA', W / 2, 980, 1, t, 0);
    return;
  }
  sea(ctx, 'ice', t);
  drawSurface(ctx, 420, t, ['#bfe6f7', '#f2fbff']);
  ctx.fillStyle = '#f4fbff';
  ctx.beginPath();
  ctx.moveTo(1380, 420);
  ctx.lineTo(1880, 420);
  ctx.lineTo(1840, 470);
  ctx.lineTo(1420, 470);
  ctx.closePath();
  ctx.fill();
  animal(ctx, 'weddell', { x: 1530, y: 395, length: 240, t });
  const u = along(t, T.seals0, T.seals0 + 2.2);
  for (let k = 0; k < 5; k++) drawFin(ctx, 120 + 800 * u + k * 120, 420, 110, 1);
  caption(ctx, 'SEALS… WASHED OFF THE ICE', W / 2, 980, 1, t, 0);
}

export function slam(ctx: CanvasRenderingContext2D, t: number): void {
  const u = ease((t - T.smallest0) / 0.7);
  sea(ctx, 'fjord', t);
  drawYouFigure(ctx, 330, 980 + 1500 * u, 330 + 2400 * (1 - u) * 0, t);
  animal(ctx, 'herring', { x: 960 - 400 * (1 - u), y: 560, length: 140 + 1400 * (1 - u), t });
}

export function calm(ctx: CanvasRenderingContext2D, t: number): void {
  sea(ctx, 'blue', t);
  herringBall(ctx, t, 1100, 520, 380, 28, 1);
  animal(ctx, 'orca', { x: 900, y: 480, length: 1300, t });
  drawYouFigure(ctx, 330, 900, 300, t);
  drawYou(ctx, 330, 580, t, 1, 0.8);
}

export const OPEN: Scene = {
  from: 0,
  to: T.smallest0 + 0.5,
  draw: (ctx, t) => {
    if (t < T.everyAnimal0) {
      lunge(ctx, t);
      icons(ctx, t);
    } else if (t < T.white0 - 0.2) references(ctx, t);
    else if (t < T.seals0 + 2.3) previews(ctx, t);
    else if (t < T.smallest0) calm(ctx, t);
    else slam(ctx, t);
    drawHuntCard(ctx, t, ease((t - T.twelve0 - 1.2) / 0.3), 'HUNT 0/12');
  },
};
