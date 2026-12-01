import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawText, PAPER_ON_INK, YELLOW_ON_INK } from '../swallowyou/text';
import { drawYouFigure } from '../sharksize/art/you';
import { whales } from './art/roster';
import { verdictInk } from './hud';
import { STEPS, YOU_M } from './ladder';
import { T } from './timeline';

/**
 * The close: all thirteen to scale on two rows of sand at ONE scale, you at
 * the left of each row, every animal's size and stamp above it, and the
 * question for the comments.
 */

const W = 1920;
const H = 1080;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));

export const LINEUP = { from: T.which - 0.3, to: T.start14 - 0.3 } as const;

/** Steps 1–9 on the top row, 10–13 below. */
const ROWS = [[0, 9, 560], [9, 13, 990]] as const;
const GAP = 0.6;
/** px per metre: the bottom row (the four biggest) fills the width. */
const K = (W - 140) / (STEPS.slice(9).reduce((s, st) => s + st.length + GAP, 0) + 1.2);

export function drawLineup(ctx: CanvasRenderingContext2D, t: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a6a96');
  g.addColorStop(1, '#0f3250');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'ALL THIRTEEN, TO SCALE', { x: W / 2, y: 60, size: 60, maxWidth: 1600 }, 700, 1, PAPER_ON_INK);
  drawText(ctx, 'WHICH WHALE SURPRISED YOU MOST?', { x: W / 2, y: 130, size: 46, maxWidth: 1600 }, 700, ease((t - T.which) / 0.3), YELLOW_ON_INK);
  for (const [a, b, ground] of ROWS) {
    ctx.fillStyle = '#a8946c';
    ctx.fillRect(0, ground, W, 14);
    drawYouFigure(ctx, 70, ground, YOU_M * K, t);
    let x = 70 + 1.2 * K;
    let lastLabel = -Infinity;
    for (let i = a; i < b; i++) {
      const st = STEPS[i]!;
      const u = ease((t - LINEUP.from - i * 0.08) / 0.4);
      const len = st.length * K;
      const y = ground - (0.12 + 0.1 * st.length) * K;
      whales()[st.id].draw(ctx, { x, y, length: len, gulp: 0, t, alpha: u });
      const labelY = ground - 330 + ((i - a) % 3) * 70 - (b === 13 ? 40 : 0);
      const mid = x + len / 2;
      const lx = Math.max(110, Math.min(W - 110, Math.max(mid, lastLabel + 180)));
      lastLabel = lx;
      ctx.save();
      ctx.globalAlpha = u * 0.6;
      ctx.strokeStyle = '#f4f1e8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, labelY + 50);
      ctx.lineTo(mid, y - 0.1 * len - 4);
      ctx.stroke();
      ctx.restore();
      drawText(ctx, st.name, { x: lx, y: labelY - 26, size: 22, maxWidth: 200 }, 700, u, PAPER_ON_INK);
      drawText(ctx, st.size, { x: lx, y: labelY, size: 20, maxWidth: 200 }, 500, u, PAPER_ON_INK);
      drawStamp(ctx, st.stamp, verdictInk(st.stamp), lx, labelY + 28, 14, t, LINEUP.from + 0.4 + i * 0.08, u, -0.05);
      x += len + GAP * K;
    }
  }
}
