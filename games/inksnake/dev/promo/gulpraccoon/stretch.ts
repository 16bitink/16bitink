import { SNAKE_W } from '../../../src/art/types';
import type { BodyPose, Pt, Strip } from '../sprites';

/**
 * The python's own skin stretched round the swallowed raccoon, after the
 * python short's (gulppython/stretch.ts), which keeps a cobra's chevrons
 * their length and stretches the skin between them. A Burmese python's
 * blotches have no bands to keep, and over a raccoon the skin stretches
 * three times its width: the whole pattern scales up instead, blotches and
 * scales spread evenly, the skin a little paler between them. Over it the
 * lump is shaded as a round body: lit along its top, its belly in shade.
 */

const EDGE_INSET = 0.3 / SNAKE_W;
/** How much of the across stretch the pattern also takes along the body (1 would keep the blotches' shape). */
const ALONG_SHARE = 0.55;
/** Strip units cropped off each edge of the pattern where it's stretched most. */
const RIM_CROP = 2.2;
/** The stretched skin's pale buff, and the lump's lit top and shaded belly. */
const STRETCHED = '#e0cfa4';
const LIT = 'rgba(255,244,214,0.5)';
const SHADE = 'rgba(46,30,18,0.55)';

function outline(b: BodyPose): Pt[] {
  const n = b.spine.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = b.spine[Math.max(0, i - 1)]!;
    const c = b.spine[Math.min(n - 1, i + 1)]!;
    const len = Math.hypot(a.x - c.x, a.y - c.y) || 1;
    const [nx, ny] = [-(a.y - c.y) / len, (a.x - c.x) / len];
    const half = (b.widths[i]! / 2) * (1 - 2 * EDGE_INSET);
    const p = b.spine[i]!;
    left.push({ x: p.x + nx * half, y: p.y + ny * half });
    right.push({ x: p.x - nx * half, y: p.y - ny * half });
  }
  return [...left, ...right.reverse()];
}

/** Across one slice of the lump (local y, -SNAKE_W/2 at the strip's lit top edge): lit top, shaded belly, the edges rolling away. */
function shadeSlice(ctx: CanvasRenderingContext2D, len: number, amount: number): void {
  const g = ctx.createLinearGradient(0, -SNAKE_W / 2, 0, SNAKE_W / 2);
  g.addColorStop(0, 'rgba(46,30,18,0.25)');
  g.addColorStop(0.16, LIT);
  g.addColorStop(0.34, 'rgba(255,244,214,0)');
  g.addColorStop(0.6, 'rgba(46,30,18,0)');
  g.addColorStop(1, SHADE);
  ctx.globalAlpha = amount;
  ctx.fillStyle = g;
  ctx.fillRect(0, -SNAKE_W / 2, len, SNAKE_W);
  ctx.globalAlpha = 1;
}

/** `stretch[i]` ≥ 1: how much the skin is stretched across at spine point i. */
export function drawStretchedBody(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, b: BodyPose, stretch: readonly number[]): void {
  const n = b.spine.length;
  if (n < 2) return;
  const tex = strip.frames[((boil % strip.frames.length) + strip.frames.length) % strip.frames.length]!;
  const res = strip.res;
  ctx.save();
  ctx.beginPath();
  outline(b).forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const base = ctx.getTransform();
  let u = b.offset ?? 0;
  for (let i = 0; i + 1 < n; i++) {
    const a = b.spine[i]!;
    const c = b.spine[i + 1]!;
    const len = Math.hypot(c.x - a.x, c.y - a.y);
    if (len < 1e-6) continue;
    const s = Math.max(1, (stretch[i]! + stretch[i + 1]!) / 2);
    const du = len / b.along / (1 + (s - 1) * ALONG_SHARE);
    const [bx, by] = [(c.x - a.x) / len, (c.y - a.y) / len];
    const across = (b.widths[i]! + b.widths[i + 1]!) / 2 / SNAKE_W;
    const u0 = ((u % strip.period) + strip.period) % strip.period;
    const along = len / du;
    const over = 0.9 / b.along;
    ctx.setTransform(base);
    ctx.transform(bx * along, by * along, by * across, -bx * across, a.x, a.y);
    // Stretched wide, the strip's own lit rim would spread into a pale band inside the outline: crop it off as the skin stretches.
    const m = RIM_CROP * Math.min(1, (s - 1) / 0.5);
    ctx.drawImage(tex, u0 * res, m * res, (du + over) * res, (SNAKE_W - 2 * m) * res, 0, -SNAKE_W / 2, du + over, SNAKE_W);
    if (s > 1.02) {
      const k = Math.min(1, (s - 1) / 0.8);
      ctx.globalAlpha = 0.22 * k;
      ctx.fillStyle = STRETCHED;
      ctx.fillRect(0, -SNAKE_W / 2, du + over, SNAKE_W);
      ctx.globalAlpha = 1;
      shadeSlice(ctx, du + over, k);
    }
    u += du;
  }
  ctx.restore();
}
