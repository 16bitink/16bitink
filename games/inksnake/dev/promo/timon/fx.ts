import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { drawTextLine, INK_ON_PAPER } from '../captions';

/**
 * Small effects: the dust a warthog raises flopping down (and a sigh's
 * puff), and the paper card with an inked map of Africa, Uganda filled in.
 */

/** Soft dust billowing out from (x, y), `k` 0 .. 1 through its life. */
export function dust(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, k: number, seed: number, dir = 0): void {
  if (k <= 0 || k >= 1) return;
  const rng = createRng(seed);
  const fade = (1 - k) ** 1.4;
  for (let i = 0; i < 16; i++) {
    const a = Math.PI + (rng() - 0.5) * Math.PI * 1.2 + dir + Math.PI / 2 * (i % 2 === 0 ? -1 : 1) * 0.6;
    const r = size * (0.25 + 0.75 * Math.sqrt(k)) * (0.5 + rng() * 0.7);
    const px = x + Math.cos(a) * r * 1.6;
    const py = y + Math.sin(a) * r * 0.35 - k * size * 0.2 * rng();
    const rr = size * (0.18 + 0.3 * k) * (0.6 + rng() * 0.6);
    glaze(ctx, px, py, rr, rr * 0.7, 0, rng() < 0.5 ? '#c9a27c' : '#b0805a', 0.55 * fade);
  }
}

/** Africa's outline, lon/lat, simplified; and Uganda's. */
const AFRICA: readonly (readonly [number, number])[] = [
  [-6, 36], [10, 37], [11, 33], [20, 31], [25, 32], [32, 31], [34, 28], [43, 12], [51, 12], [51, 10], [48, 5], [42, -1], [40, -5], [39, -10],
  [40, -15], [35, -20], [35, -24], [33, -26], [32, -29], [27, -34], [20, -35], [18, -32], [14, -23], [12, -17], [13, -11], [12, -5], [9, -1],
  [9, 4], [6, 4], [-2, 5], [-8, 4], [-13, 8], [-17, 14], [-17, 21], [-13, 27], [-10, 30], [-6, 36],
];
const UGANDA: readonly (readonly [number, number])[] = [
  [29.6, -1.4], [29.9, 0.5], [31, 2.3], [33.5, 3.7], [34.1, 4.2], [35, 1.5], [34, -1], [31.7, -1], [29.6, -1.4],
];

/** The map card, centred at (cx, cy), `w` wide, in on `k` (0 .. 1). */
export function mapCard(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, k: number, label: string): void {
  if (k <= 0) return;
  const h = w * 1.12;
  const s = 0.8 + 0.2 * k;
  ctx.save();
  ctx.globalAlpha = Math.min(1, k * 1.4);
  ctx.translate(cx, cy);
  ctx.rotate(0.05 * (1 - k) + 0.03);
  ctx.scale(s, s);
  // The card: warm paper, a soft shadow, a thin ink border.
  ctx.fillStyle = 'rgba(40,24,12,0.28)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 14);
  ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#f6ecd6');
  g.addColorStop(1, '#e6d5b3');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,22,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // The map: lon -18 .. 52, lat -36 .. 38, fitted into the card above the label.
  const sx = (w * 0.8) / 70;
  const toX = (lon: number): number => (lon - 17) * sx;
  const toY = (lat: number): number => -(lat - 1) * sx - h * 0.08;
  const path = (pts: readonly (readonly [number, number])[]): void => {
    ctx.beginPath();
    pts.forEach(([lon, lat], i) => (i === 0 ? ctx.moveTo(toX(lon), toY(lat)) : ctx.lineTo(toX(lon), toY(lat))));
    ctx.closePath();
  };
  path(AFRICA);
  ctx.fillStyle = '#d9c39a';
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  path(UGANDA);
  ctx.fillStyle = '#c0532e';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A ring round Uganda so it reads at a glance.
  ctx.strokeStyle = '#c0532e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(toX(32.3), toY(1.4), w * 0.09, 0, Math.PI * 2);
  ctx.stroke();
  drawTextLine(ctx, label, 0, h / 2 - h * 0.11, w * 0.2, 700, Math.min(1, k * 1.4), INK_ON_PAPER);
  ctx.restore();
}
