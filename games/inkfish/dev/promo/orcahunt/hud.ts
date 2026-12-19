import { drawYouFigure } from '../sharksize/art/you';
import { drawCard, drawText } from '../swallowyou/text';
import { GROUND_Y } from './camera';
import { TAG_INK, TAGS } from './facts';
import { huntAt, nextStep, NO_SKIP, STEPS, stepAt } from './ladder';
import { T } from './timeline';
import { ease, GREEN_ON_INK, INK_ON_PAPER, PAPER, PAPER_ON_INK, placedLine, stamp, textWidth, win, YELLOW, YELLOW_ON_INK } from './ui';

/**
 * The readouts over the stage: the prey's name top left, the locked "?"
 * card under it, the HUNT n/12 card top right, the counter on the sand band
 * (size · = N YOU · = N ORCA · weight, stamped) and the one-line tags.
 */

const W = 1920;

/** The counter on the sand band and the name top left. */
export function drawCounter(ctx: CanvasRenderingContext2D, t: number, skip: ReadonlySet<number> = NO_SKIP): void {
  const i = stepAt(t, skip);
  if (i < 0) return;
  const st = STEPS[i]!;
  const next = nextStep(i, skip)?.from ?? Infinity;
  const a = ease((t - st.from - 0.5) / 0.4) * (1 - ease((t - next + 0.3) / 0.3));
  if (a <= 0) return;
  drawText(ctx, st.name, { x: 40, y: 58, size: 58, maxWidth: 900, left: true }, 700, a, PAPER_ON_INK);
  const y1 = GROUND_Y + 80;
  drawText(ctx, st.size, { x: 40, y: y1, size: 48, maxWidth: 1040, left: true }, 700, a, PAPER_ON_INK);
  const w1 = textWidth(ctx, st.size, 48, 700, 1040);
  stamp(ctx, st.stamp, 40 + w1 + 110, y1 + 2, t, st.from + 1.1, a, 26);
  const you = `= ${st.you} YOU`;
  drawText(ctx, you, { x: 40, y: y1 + 54, size: 42, maxWidth: 520, left: true }, 700, a, YELLOW_ON_INK);
  const wy = textWidth(ctx, you, 42, 700, 520);
  drawText(ctx, `= ${st.orca} ORCA${st.length > 7.7 ? 'S' : ''}`, { x: 40 + wy + 50, y: y1 + 54, size: 42, maxWidth: 560, left: true }, 700, a, PAPER_ON_INK);
  drawText(ctx, st.weight, { x: 40, y: y1 + 100, size: 26, maxWidth: 1300, left: true }, 500, a, PAPER_ON_INK);
}

/** The HUNT n/12 card top right; it pops when the count ticks. */
export function drawHuntCard(ctx: CanvasRenderingContext2D, t: number, alpha = 1, text?: string): void {
  if (alpha <= 0) return;
  const n = huntAt(t);
  const tick = STEPS.find((s) => s.hunt === n);
  const at = n === 10 ? T.step10 : tick?.from ?? -9;
  const pop = 1 + 0.25 * Math.max(0, 1 - (t - at) / 0.3) * (t >= at ? 1 : 0);
  const label = text ?? `HUNT ${n}/12`;
  const w = Math.max(300, textWidth(ctx, label, 40, 700, 900) + 60);
  ctx.save();
  ctx.translate(W - 30 - w / 2, 52);
  ctx.scale(pop, pop);
  drawCard(ctx, -w / 2, -34, w, 68, alpha * 0.95, YELLOW);
  drawText(ctx, label, { x: 0, y: 2, size: 40, maxWidth: w - 30 }, 700, alpha, INK_ON_PAPER);
  ctx.restore();
}

/** The locked card top left: "? THE ONE THEY DON'T HUNT", a blurred silhouette (you) inside. */
export function drawLock(ctx: CanvasRenderingContext2D, t: number, alpha = 1, x = 40, y = 118): void {
  const a = alpha * win(t, T.except0, T.you15, 0.4);
  if (a <= 0) return;
  const shake = [T.remember, T.afraid, T.dontHunt].find((s) => t > s && t < s + 1);
  const dx = shake !== undefined ? 8 * Math.sin((t - shake) * 50) : 0;
  const glow = win(t, T.remember, T.lastStep, 0.3);
  ctx.save();
  ctx.translate(x + dx, y);
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha = glow * 0.5;
    ctx.fillStyle = YELLOW;
    ctx.fillRect(-14, -36, 560, 72);
    ctx.restore();
  }
  drawCard(ctx, -8, -28, 540, 56, a * 0.94, PAPER);
  drawText(ctx, "? THE ONE THEY DON'T HUNT", { x: 70, y: 2, size: 32, maxWidth: 440, left: true }, 700, a, INK_ON_PAPER);
  for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 0]] as const) drawYouFigure(ctx, 30 + ox, 22 + oy, 44, t, a * 0.18);
  ctx.restore();
}

export function drawTags(ctx: CanvasRenderingContext2D, t: number): void {
  for (const tg of TAGS) {
    if (t < tg.at || t > tg.until + 0.3) continue;
    const a = win(t, tg.at, tg.until, 0.25);
    placedLine(ctx, tg.place, tg.text, a, t, tg.at, tg.stamp, TAG_INK(tg, PAPER_ON_INK, YELLOW_ON_INK, GREEN_ON_INK));
  }
}
